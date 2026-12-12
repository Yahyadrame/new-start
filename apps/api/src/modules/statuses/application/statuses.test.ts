import { describe, expect, it, vi } from 'vitest';
import { StatusesService, utcDay, type StatusAgent, type StatusesStore } from './statuses.js';

const jade: StatusAgent = { id: 'a1', slug: 'jade', topicSlug: 'daily' };
const free: StatusAgent = { id: 'a2', slug: 'sam', topicSlug: null };
const now = new Date('2026-12-11T23:30:00Z');

const item = (postId: string, viewed: boolean) =>
  ({ postId, viewed }) as unknown as import('@newstart/shared').StatusListItem;

function makeStore(over: Partial<StatusesStore> = {}): StatusesStore {
  return {
    profile: vi.fn().mockResolvedValue({ level: 'B1', birthYear: 2000 }),
    agents: vi.fn().mockResolvedValue([jade]),
    postedAgentIds: vi.fn().mockResolvedValue(new Set()),
    countFresh: vi.fn().mockResolvedValue(0),
    freshAt: vi.fn().mockResolvedValue('item-x'),
    oldestPublished: vi.fn().mockResolvedValue(null),
    createPost: vi.fn().mockResolvedValue(undefined),
    list: vi.fn().mockResolvedValue([]),
    markViewed: vi.fn().mockResolvedValue(true),
    ...over,
  };
}

describe('utcDay', () => {
  it('ramène à minuit UTC', () => {
    expect(utcDay(now).toISOString()).toBe('2026-12-11T00:00:00.000Z');
  });
});

describe('StatusesService.list', () => {
  it('rend une liste vide si la personne est inconnue', async () => {
    const store = makeStore({ profile: vi.fn().mockResolvedValue(null) });
    expect(await new StatusesService(store).list('u1', now)).toEqual([]);
    expect(store.createPost).not.toHaveBeenCalled();
  });

  it("pioche d'abord dans les entrées du contact, au hasard", async () => {
    const countFresh = vi.fn().mockResolvedValue(10);
    const freshAt = vi.fn().mockResolvedValue('item-7');
    const store = makeStore({ countFresh, freshAt });
    await new StatusesService(store, () => 0.75).list('u1', now);
    expect(countFresh).toHaveBeenCalledTimes(1);
    expect(countFresh).toHaveBeenCalledWith(jade, 'B1', 'agent');
    expect(freshAt).toHaveBeenCalledWith(jade, 'B1', 'agent', 7);
    expect(store.createPost).toHaveBeenCalledWith('a1', utcDay(now), 'B1', 'item-7');
  });

  it('descend au thème puis aux entrées générales quand le tiroir est vide', async () => {
    const countFresh = vi.fn(async (_a, _l, tier: string) => (tier === 'general' ? 3 : 0));
    const store = makeStore({ countFresh });
    await new StatusesService(store, () => 0).list('u1', now);
    expect(countFresh.mock.calls.map((c) => c[2])).toEqual(['agent', 'topic', 'general']);
    expect(store.freshAt).toHaveBeenCalledWith(jade, 'B1', 'general', 0);
  });

  it('saute le thème pour un contact sans thème', async () => {
    const countFresh = vi.fn().mockResolvedValue(0);
    const store = makeStore({ agents: vi.fn().mockResolvedValue([free]), countFresh });
    await new StatusesService(store).list('u1', now);
    expect(countFresh.mock.calls.map((c) => c[2])).toEqual(['agent', 'general']);
  });

  it('refait passer la plus ancienne quand tout a déjà été publié', async () => {
    const store = makeStore({ oldestPublished: vi.fn().mockResolvedValue('item-old') });
    await new StatusesService(store).list('u1', now);
    expect(store.createPost).toHaveBeenCalledWith('a1', utcDay(now), 'B1', 'item-old');
  });

  it("ne publie rien s'il n'existe aucune entrée", async () => {
    const store = makeStore();
    await new StatusesService(store).list('u1', now);
    expect(store.createPost).not.toHaveBeenCalled();
  });

  it('ne republie pas un contact qui a déjà son statut du jour', async () => {
    const store = makeStore({ postedAgentIds: vi.fn().mockResolvedValue(new Set(['a1'])) });
    await new StatusesService(store).list('u1', now);
    expect(store.countFresh).not.toHaveBeenCalled();
    expect(store.createPost).not.toHaveBeenCalled();
  });

  it('demande les contacts « Amour » seulement aux majeurs', async () => {
    const store = makeStore({
      profile: vi.fn().mockResolvedValue({ level: 'A1', birthYear: 2012 }),
    });
    await new StatusesService(store).list('u1', now);
    expect(store.agents).toHaveBeenCalledWith('u1', false);
    const adult = makeStore();
    await new StatusesService(adult).list('u1', now);
    expect(adult.agents).toHaveBeenCalledWith('u1', true);
  });

  it('met les statuts non vus avant les vus, sans changer leur ordre', async () => {
    const store = makeStore({
      list: vi.fn().mockResolvedValue([item('p1', true), item('p2', false), item('p3', false)]),
    });
    const out = await new StatusesService(store).list('u1', now);
    expect(out.map((i) => i.postId)).toEqual(['p2', 'p3', 'p1']);
  });
});

describe('StatusesService.markViewed', () => {
  it('enregistre le « vu »', async () => {
    const store = makeStore();
    await new StatusesService(store).markViewed('u1', 'p1');
    expect(store.markViewed).toHaveBeenCalledWith('u1', 'p1');
  });

  it("répond 404 si le statut n'existe pas", async () => {
    const store = makeStore({ markViewed: vi.fn().mockResolvedValue(false) });
    await expect(new StatusesService(store).markViewed('u1', 'nope')).rejects.toMatchObject({
      status: 404,
    });
  });
});
