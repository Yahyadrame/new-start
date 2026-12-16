import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminStatusesStore } from './prisma-admin-statuses.store.js';

const make = (db: Record<string, unknown>) =>
  new PrismaAdminStatusesStore(db as unknown as PrismaService);

describe('PrismaAdminStatusesStore.counts', () => {
  it('compte par état, 0 pour un état absent', async () => {
    const groupBy = vi.fn().mockResolvedValue([
      { state: 'APPROVED', _count: { _all: 7 } },
      { state: 'ARCHIVED', _count: { _all: 2 } },
    ]);
    expect(await make({ statusItem: { groupBy } }).counts()).toEqual({
      DRAFT: 0,
      APPROVED: 7,
      ARCHIVED: 2,
    });
  });
});

describe('PrismaAdminStatusesStore.list', () => {
  it('lit la page, plus récentes d’abord, avec le total', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'i1', agentSlug: null, posts: [] }]);
    const count = vi.fn().mockResolvedValue(9);
    const out = await make({ statusItem: { findMany, count } }).list({ skip: 50, take: 50 });
    expect(out).toEqual({
      items: [{ id: 'i1', agentSlug: null, agentName: null, views: 0 }],
      total: 9,
    });
    expect(findMany.mock.calls[0]?.[0]).toMatchObject({
      where: {},
      orderBy: { id: 'desc' },
      skip: 50,
      take: 50,
    });
    expect(count).toHaveBeenCalledWith({ where: {} });
  });

  it('donne le nom du contact et additionne les vues', async () => {
    const views = (n: number) => ({ _count: { views: n } });
    const findMany = vi.fn().mockResolvedValue([
      { id: 'i1', agentSlug: 'leo', posts: [views(2), views(3)] },
      { id: 'i2', agentSlug: 'parti', posts: [] },
    ]);
    const count = vi.fn().mockResolvedValue(2);
    const agents = vi.fn().mockResolvedValue([{ slug: 'leo', name: 'Léo' }]);
    const out = await make({
      statusItem: { findMany, count },
      agent: { findMany: agents },
    }).list({ skip: 0, take: 50 });
    expect(out.items.map((i) => [i.agentName, i.views])).toEqual([
      ['Léo', 5],
      [null, 0],
    ]);
    expect(agents.mock.calls[0]?.[0].where).toEqual({ slug: { in: ['leo', 'parti'] } });
  });

  it('filtre par état et cherche dans le titre et les deux textes', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    await make({ statusItem: { findMany, count } }).list({
      state: 'DRAFT',
      q: 'borrow',
      skip: 0,
      take: 50,
    });
    const where = findMany.mock.calls[0]?.[0].where;
    expect(where.state).toBe('DRAFT');
    expect(where.OR).toEqual([
      { headline: { contains: 'borrow', mode: 'insensitive' } },
      { bodyEn: { contains: 'borrow', mode: 'insensitive' } },
      { bodyFr: { contains: 'borrow', mode: 'insensitive' } },
    ]);
    expect(count).toHaveBeenCalledWith({ where });
  });
});

describe('PrismaAdminStatusesStore.add', () => {
  it('ajoute avec la source « admin », validées, sans doublon', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 1 });
    const item = { kind: 'TIP', headline: 'T', bodyEn: 'a', bodyFr: 'b', hash: 'h' };
    const out = await make({ statusItem: { createMany } }).add([item] as never);
    expect(out).toBe(1);
    expect(createMany).toHaveBeenCalledWith({
      data: [{ ...item, source: 'admin', state: 'APPROVED' }],
      skipDuplicates: true,
    });
  });
});

describe('PrismaAdminStatusesStore.addDrafts', () => {
  it('ajoute avec la source « ai », en brouillon, sans doublon', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 2 });
    const item = { kind: 'TIP', headline: 'T', bodyEn: 'a', bodyFr: 'b', hash: 'h' };
    expect(await make({ statusItem: { createMany } }).addDrafts([item] as never)).toBe(2);
    expect(createMany).toHaveBeenCalledWith({
      data: [{ ...item, source: 'ai', state: 'DRAFT' }],
      skipDuplicates: true,
    });
  });
});

describe('PrismaAdminStatusesStore.setState', () => {
  it('rend vrai si l’entrée existe, faux sinon', async () => {
    const updateMany = vi
      .fn()
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const store = make({ statusItem: { updateMany } });
    expect(await store.setState('i1', 'ARCHIVED')).toBe(true);
    expect(updateMany).toHaveBeenCalledWith({ where: { id: 'i1' }, data: { state: 'ARCHIVED' } });
    expect(await store.setState('nope', 'ARCHIVED')).toBe(false);
  });
});

describe('PrismaAdminStatusesStore.setStates', () => {
  it('change l’état de toutes les entrées du lot et rend combien existent', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 2 });
    const out = await make({ statusItem: { updateMany } }).setStates(
      ['i1', 'i2', 'gone'],
      'APPROVED',
    );
    expect(out).toBe(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['i1', 'i2', 'gone'] } },
      data: { state: 'APPROVED' },
    });
  });
});

describe('PrismaAdminStatusesStore, journal', () => {
  it('écrit une ligne avec la personne, l’action et le détail', async () => {
    const create = vi.fn().mockResolvedValue({});
    await make({ adminLog: { create } }).log('a1', 'import', '2 ajoutées sur 2 lues');
    expect(create).toHaveBeenCalledWith({
      data: { userId: 'a1', action: 'import', detail: '2 ajoutées sur 2 lues' },
    });
  });

  it('lit les dernières lignes avec le prénom, ou null si le compte n’existe plus', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'l1',
        action: 'import',
        detail: 'd',
        createdAt: new Date('2026-12-12T10:00:00Z'),
        user: { firstName: 'Awa' },
      },
      {
        id: 'l2',
        action: 'state',
        detail: 'e',
        createdAt: new Date('2026-12-12T09:00:00Z'),
        user: null,
      },
    ]);
    const out = await make({ adminLog: { findMany } }).recentLogs(50);
    expect(out).toEqual([
      {
        id: 'l1',
        admin: 'Awa',
        action: 'import',
        detail: 'd',
        createdAt: '2026-12-12T10:00:00.000Z',
      },
      {
        id: 'l2',
        admin: null,
        action: 'state',
        detail: 'e',
        createdAt: '2026-12-12T09:00:00.000Z',
      },
    ]);
    expect(findMany.mock.calls[0]?.[0]).toMatchObject({ orderBy: { createdAt: 'desc' }, take: 50 });
  });
});
