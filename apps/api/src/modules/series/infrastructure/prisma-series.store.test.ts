import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaSeriesStore } from './prisma-series.store.js';

function setup(created = 1) {
  const db = {
    user: {
      findUnique: vi.fn().mockResolvedValue({
        timezone: 'Africa/Dakar',
        streakDays: 0,
        lastActiveDay: null,
        pausedUntil: null,
      }),
      update: vi.fn(),
    },
    episodeProgress: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ episodeId: 's1e01', completedDay: new Date('2026-12-02') }]),
      createMany: vi.fn().mockResolvedValue({ count: created }),
    },
    dailyActivity: { upsert: vi.fn() },
    $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db));
  return { db, store: new PrismaSeriesStore(db as unknown as PrismaService) };
}

describe('PrismaSeriesStore', () => {
  it('rend le jour local et les épisodes terminés', async () => {
    const { store } = setup();
    expect(await store.progress('u', new Date('2026-12-03T10:00:00Z'))).toEqual({
      today: '2026-12-03',
      doneDays: new Map([['s1e01', '2026-12-02']]),
    });
  });

  it('compte l’XP au total et dans le jour', async () => {
    const { db, store } = setup();
    await store.complete('u', 's1e02', '2026-12-03', 30);
    expect(db.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ xp: { increment: 30 } }) }),
    );
    expect(db.dailyActivity.upsert).toHaveBeenCalled();
  });

  it('ne redonne pas d’XP pour un épisode déjà enregistré', async () => {
    const { db, store } = setup(0);
    await store.complete('u', 's1e02', '2026-12-03', 30);
    expect(db.user.update).not.toHaveBeenCalled();
    expect(db.dailyActivity.upsert).not.toHaveBeenCalled();
  });
});
