import { describe, expect, it, vi } from 'vitest';
import { AdminContentService, type AdminContentStore, CONTENT_PAGE } from './admin-content.js';

const word = (id: number) => ({ id, text: `w${id}`, translation: 't', week: 1, stress: null });
const make = (rows = [word(1)], done: Record<string, number> = { s1e01: 30 }, users = 100) => {
  const store = {
    words: vi.fn().mockResolvedValue({ rows, total: 1339 }),
    expressions: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
    completions: vi.fn().mockResolvedValue(done),
    users: vi.fn().mockResolvedValue(users),
  } satisfies AdminContentStore;
  const titles = [
    { id: 's1e01', title: 'Premier jour' },
    { id: 's1e02', title: 'Le café' },
  ];
  return { store, service: new AdminContentService(store, titles) };
};

describe('AdminContentService', () => {
  it('coupe la recherche, demande une ligne de plus et rend le total', async () => {
    const { service, store } = make();
    const result = await service.words('  hello ', 5);
    expect(store.words).toHaveBeenCalledWith('hello', 5, CONTENT_PAGE + 1);
    expect(result).toEqual({ items: [word(1)], nextCursor: null, total: 1339 });
  });

  it('donne un curseur quand il reste des lignes', async () => {
    const rows = Array.from({ length: CONTENT_PAGE + 1 }, (_, i) => word(i + 1));
    const { service } = make(rows);
    const result = await service.words('', null);
    expect(result.items).toHaveLength(CONTENT_PAGE);
    expect(result.nextCursor).toBe(CONTENT_PAGE);
  });

  it('lit aussi les expressions', async () => {
    const { service, store } = make();
    expect((await service.expressions('x', null)).items).toEqual([]);
    expect(store.expressions).toHaveBeenCalledWith('x', null, CONTENT_PAGE + 1);
  });

  it('calcule la part des inscrits qui ont terminé chaque épisode', async () => {
    const { service } = make();
    expect(await service.episodes()).toEqual([
      { id: 's1e01', title: 'Premier jour', completed: 30, rate: 0.3 },
      { id: 's1e02', title: 'Le café', completed: 0, rate: 0 },
    ]);
  });

  it('ne divise pas par zéro sans inscrit', async () => {
    const { service } = make([], {}, 0);
    expect((await service.episodes())[0]?.rate).toBe(0);
  });
});
