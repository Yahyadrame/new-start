import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaStatusesStore } from './prisma-statuses.store.js';

const jade = { id: 'a1', slug: 'jade', topicSlug: 'daily' };
const make = (db: Record<string, unknown>) =>
  new PrismaStatusesStore(db as unknown as PrismaService);

describe('PrismaStatusesStore.agents', () => {
  it('écarte les thèmes réservés aux majeurs pour un mineur', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { id: 'a1', slug: 'jade', topic: { slug: 'daily' } },
      { id: 'a2', slug: 'x', topic: null },
    ]);
    const agents = await make({ agent: { findMany } }).agents('u1', false);
    expect(agents).toEqual([jade, { id: 'a2', slug: 'x', topicSlug: null }]);
    expect(findMany.mock.calls[0]?.[0].where).toEqual({
      isActive: true,
      NOT: { topic: { adultOnly: true } },
      conversations: { some: { userId: 'u1' } },
    });
  });

  it('garde tous les contacts actifs pour un majeur', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await make({ agent: { findMany } }).agents('u1', true);
    expect(findMany.mock.calls[0]?.[0].where).toEqual({
      isActive: true,
      conversations: { some: { userId: 'u1' } },
    });
  });
});

describe('PrismaStatusesStore, tirage', () => {
  it('cherche dans le tiroir du contact les entrées validées, de son niveau, jamais publiées par lui', async () => {
    const count = vi.fn().mockResolvedValue(4);
    await make({ statusItem: { count } }).countFresh(jade, 'B1', 'agent');
    expect(count).toHaveBeenCalledWith({
      where: {
        state: 'APPROVED',
        OR: [{ level: null }, { level: 'B1' }],
        posts: { none: { agentId: 'a1', level: 'B1' } },
        agentSlug: 'jade',
      },
    });
  });

  it('cible le thème, puis les entrées générales', async () => {
    const count = vi.fn().mockResolvedValue(0);
    const store = make({ statusItem: { count } });
    await store.countFresh(jade, 'A2', 'topic');
    await store.countFresh(jade, 'A2', 'general');
    expect(count.mock.calls[0]?.[0].where).toMatchObject({ agentSlug: null, topicSlug: 'daily' });
    expect(count.mock.calls[1]?.[0].where).toMatchObject({ agentSlug: null, topicSlug: null });
  });

  it("rend l'entrée à la position tirée, ou null", async () => {
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'i9' }])
      .mockResolvedValueOnce([]);
    const store = make({ statusItem: { findMany } });
    expect(await store.freshAt(jade, 'B1', 'agent', 3)).toBe('i9');
    expect(findMany.mock.calls[0]?.[0]).toMatchObject({ skip: 3, take: 1, orderBy: { id: 'asc' } });
    expect(await store.freshAt(jade, 'B1', 'agent', 0)).toBeNull();
  });
});

describe('PrismaStatusesStore, publication', () => {
  it('lit les contacts qui ont déjà publié', async () => {
    const findMany = vi.fn().mockResolvedValue([{ agentId: 'a1' }]);
    const day = new Date('2026-12-11');
    const out = await make({ statusPost: { findMany } }).postedAgentIds(day, 'B1');
    expect([...out]).toEqual(['a1']);
    expect(findMany.mock.calls[0]?.[0].where).toEqual({ day, level: 'B1' });
  });

  it("rend l'entrée publiée le plus anciennement, ou null", async () => {
    const findFirst = vi.fn().mockResolvedValueOnce({ itemId: 'i1' }).mockResolvedValueOnce(null);
    const store = make({ statusPost: { findFirst } });
    expect(await store.oldestPublished('a1', 'B1')).toBe('i1');
    expect(findFirst.mock.calls[0]?.[0].orderBy).toEqual({ day: 'asc' });
    expect(await store.oldestPublished('a1', 'B1')).toBeNull();
  });

  it('publie sans erreur si un autre appel est passé avant', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 0 });
    const day = new Date('2026-12-11');
    await make({ statusPost: { createMany } }).createPost('a1', day, 'B1', 'i1');
    expect(createMany).toHaveBeenCalledWith({
      data: [{ agentId: 'a1', day, level: 'B1', itemId: 'i1' }],
      skipDuplicates: true,
    });
  });
});

describe('PrismaStatusesStore.list', () => {
  it('assemble la ligne et dit si la personne a vu le statut', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'p1',
        day: new Date('2026-12-11T00:00:00Z'),
        agent: { slug: 'jade', name: 'Jade', initials: 'J', accent: 'en-US' },
        item: { kind: 'WORD', headline: 'Mot du jour', bodyEn: 'borrow', bodyFr: 'emprunter' },
        views: [{ id: 'v1' }],
      },
      {
        id: 'p2',
        day: new Date('2026-12-11T00:00:00Z'),
        agent: { slug: 'sam', name: 'Sam', initials: 'S', accent: 'en-GB' },
        item: { kind: 'TIP', headline: 'Astuce', bodyEn: 'a', bodyFr: 'b' },
        views: [],
      },
    ]);
    const out = await make({ statusPost: { findMany } }).list('u1', new Date(), 'B1', false);
    expect(out[0]).toEqual({
      postId: 'p1',
      agent: { slug: 'jade', name: 'Jade', initials: 'J', accent: 'en-US' },
      kind: 'WORD',
      headline: 'Mot du jour',
      bodyEn: 'borrow',
      bodyFr: 'emprunter',
      day: '2026-12-11',
      viewed: true,
    });
    expect(out[1]?.viewed).toBe(false);
    expect(findMany.mock.calls[0]?.[0].select.views).toEqual({
      where: { userId: 'u1' },
      select: { id: true },
    });
    expect(findMany.mock.calls[0]?.[0].where.agent).toEqual({
      isActive: true,
      NOT: { topic: { adultOnly: true } },
      conversations: { some: { userId: 'u1' } },
    });
  });
});

describe('PrismaStatusesStore.markViewed', () => {
  it("rend faux sans rien écrire si le statut n'existe pas", async () => {
    const upsert = vi.fn();
    const store = make({
      statusPost: { findUnique: vi.fn().mockResolvedValue(null) },
      statusView: { upsert },
    });
    expect(await store.markViewed('u1', 'p1')).toBe(false);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('note le « vu » une seule fois par personne et par statut', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const store = make({
      statusPost: { findUnique: vi.fn().mockResolvedValue({ id: 'p1' }) },
      statusView: { upsert },
    });
    expect(await store.markViewed('u1', 'p1')).toBe(true);
    expect(upsert).toHaveBeenCalledWith({
      where: { userId_postId: { userId: 'u1', postId: 'p1' } },
      create: { userId: 'u1', postId: 'p1' },
      update: {},
    });
  });
});
