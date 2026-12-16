import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminStatsStore } from './prisma-admin-stats.store.js';

const from = new Date('2026-12-10T00:00:00Z');

function setup() {
  const db = {
    user: {
      count: vi.fn().mockResolvedValue(12),
      findMany: vi.fn().mockResolvedValue([{ createdAt: from }]),
    },
    dailyActivity: { groupBy: vi.fn() },
    episodeProgress: {
      groupBy: vi.fn().mockResolvedValue([{ completedDay: from, _count: { _all: 2 } }]),
    },
  };
  return { db, store: new PrismaAdminStatsStore(db as unknown as PrismaService) };
}

describe('PrismaAdminStatsStore', () => {
  it('compte une personne active une seule fois sur la période', async () => {
    const { db, store } = setup();
    db.dailyActivity.groupBy.mockResolvedValue([{ userId: 'u1' }, { userId: 'u2' }]);
    expect(await store.activeSince(from)).toBe(2);
    expect(db.dailyActivity.groupBy).toHaveBeenCalledWith({
      by: ['userId'],
      where: { day: { gte: from } },
    });
  });

  it('agrège actifs et messages par jour sans lire les messages', async () => {
    const { db, store } = setup();
    db.dailyActivity.groupBy.mockResolvedValue([
      { day: from, _count: { _all: 3 }, _sum: { messagesSent: null } },
    ]);
    expect(await store.activity(from)).toEqual([{ day: from, active: 3, messages: 0 }]);
  });

  it('rend les inscrits, leurs dates et les épisodes terminés', async () => {
    const { db, store } = setup();
    expect(await store.totalUsers()).toBe(12);
    expect(await store.signups(from)).toEqual([from]);
    expect(await store.episodes(from)).toEqual([{ day: from, count: 2 }]);
    expect(db.user.findMany).toHaveBeenCalledWith({
      where: { createdAt: { gte: from } },
      select: { createdAt: true },
    });
  });
});
