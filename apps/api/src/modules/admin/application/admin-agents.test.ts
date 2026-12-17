import { describe, expect, it, vi } from 'vitest';
import { AdminAgentsService, type AdminAgentsStore } from './admin-agents.js';

const make = (name: string | null = 'Jade') => {
  const store = {
    overview: vi.fn().mockResolvedValue({ agents: [], topics: [], totalConversations: 0 }),
    setActive: vi.fn().mockResolvedValue(name),
  } satisfies AdminAgentsStore;
  const journal = { record: vi.fn().mockResolvedValue(undefined) };
  return { store, journal, service: new AdminAgentsService(store, journal) };
};

describe('AdminAgentsService', () => {
  it('rend la vue d’ensemble du magasin', async () => {
    expect(await make().service.overview()).toEqual({
      agents: [],
      topics: [],
      totalConversations: 0,
    });
  });

  it('active ou coupe un contact et le note au journal avec son identifiant', async () => {
    const { service, store, journal } = make();
    await service.setActive('a1', 'jade', false);
    await service.setActive('a1', 'jade', true);
    expect(store.setActive.mock.calls).toEqual([
      ['jade', false],
      ['jade', true],
    ]);
    expect(journal.record.mock.calls).toEqual([
      ['a1', 'contact', 'Jade désactivé', 'jade'],
      ['a1', 'contact', 'Jade activé', 'jade'],
    ]);
  });

  it('404 pour un contact inconnu, rien au journal', async () => {
    const { service, journal } = make(null);
    await expect(service.setActive('a1', 'x', true)).rejects.toMatchObject({ status: 404 });
    expect(journal.record).not.toHaveBeenCalled();
  });
});
