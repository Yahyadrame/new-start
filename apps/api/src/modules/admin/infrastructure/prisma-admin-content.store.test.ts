import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminContentStore } from './prisma-admin-content.store.js';

const make = () => {
  const table = () => ({
    findMany: vi.fn().mockResolvedValue([{ id: 1 }]),
    count: vi.fn().mockResolvedValue(7),
  });
  const db = {
    word: table(),
    expression: table(),
    episodeProgress: {
      groupBy: vi.fn().mockResolvedValue([{ episodeId: 's1e01', _count: { _all: 4 } }]),
    },
    user: { count: vi.fn().mockResolvedValue(9) },
  };
  return { db, store: new PrismaAdminContentStore(db as unknown as PrismaService) };
};

describe('PrismaAdminContentStore', () => {
  it('cherche un mot sans tenir compte de la casse, après le curseur', async () => {
    const { db, store } = make();
    expect(await store.words('Hel', 10, 31)).toEqual({ rows: [{ id: 1 }], total: 7 });
    expect(db.word.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { text: { contains: 'Hel', mode: 'insensitive' }, id: { gt: 10 } },
      orderBy: { id: 'asc' },
      take: 31,
    });
    expect(db.word.count).toHaveBeenCalledWith({
      where: { text: { contains: 'Hel', mode: 'insensitive' } },
    });
  });

  it('lit tout sans recherche ni curseur', async () => {
    const { db, store } = make();
    await store.expressions('', null, 31);
    expect(db.expression.findMany.mock.calls[0]?.[0].where).toEqual({});
    expect(Object.keys(db.expression.findMany.mock.calls[0]?.[0].select).sort()).toEqual([
      'id',
      'meaningFr',
      'register',
      'situation',
      'text',
      'week',
    ]);
  });

  it('compte les épisodes terminés et les inscrits', async () => {
    const { store } = make();
    expect(await store.completions()).toEqual({ s1e01: 4 });
    expect(await store.users()).toBe(9);
  });
});
