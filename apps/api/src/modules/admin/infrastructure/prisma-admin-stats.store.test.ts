import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminStatsStore } from './prisma-admin-stats.store.js';

const from = new Date('2026-12-10T00:00:00Z');

function setup() {
  const db = {
    user: {
      count: vi.fn().mockResolvedValue(12),
      findMany: vi.fn().mockResolvedValue([{ createdAt: from }]),
      groupBy: vi.fn(),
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
      { day: from, _count: { _all: 3 }, _sum: { messagesSent: null, gamesPlayed: 2 } },
    ]);
    expect(await store.activity(from)).toEqual([{ day: from, active: 3, messages: 0, games: 2 }]);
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

  it('lit la cohorte sans identifiant ni message', async () => {
    const { db, store } = setup();
    db.user.findMany.mockResolvedValue([
      { createdAt: from, timezone: 'UTC', activities: [{ day: from }] },
    ]);
    expect(await store.cohort(from)).toEqual([{ createdAt: from, timezone: 'UTC', days: [from] }]);
    expect(db.user.findMany).toHaveBeenCalledWith({
      where: { createdAt: { gte: from } },
      select: { createdAt: true, timezone: true, activities: { select: { day: true } } },
    });
  });

  it('compte les inscrits par niveau, objectif, langue, année et épisode', async () => {
    const { db, store } = setup();
    db.user.groupBy.mockImplementation(async ({ by: [field] }: { by: string[] }) => [
      { [String(field)]: field === 'birthYear' ? null : 'x', _count: { _all: 2 } },
    ]);
    db.episodeProgress.groupBy.mockResolvedValue([{ episodeId: 'ep1', _count: { _all: 3 } }]);
    expect(await store.breakdown()).toEqual({
      levels: { x: 2 },
      goals: { x: 2 },
      locales: { x: 2 },
      birthYears: { '': 2 },
      episodes: { ep1: 3 },
    });
  });
});
