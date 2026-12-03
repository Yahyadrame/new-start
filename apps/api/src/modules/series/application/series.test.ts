import { describe, expect, it, vi } from 'vitest';
import { SeriesService, type SeriesStore } from './series.js';

function setup(done: [string, string][] = []) {
  const doneDays = new Map(done);
  const store = {
    progress: vi.fn(async () => ({ today: '2026-12-03', doneDays })),
    complete: vi.fn<SeriesStore['complete']>(async (_u, id, day) => {
      doneDays.set(id, day);
    }),
  };
  return { store, service: new SeriesService(store) };
}

describe('SeriesService', () => {
  it('rend les 7 épisodes avec leur état', async () => {
    const { episodes } = await setup().service.season('u');
    expect(episodes).toHaveLength(7);
    expect(episodes[0]).toEqual({ id: 's1e01', status: 'available' });
    expect(episodes[1]?.status).toBe('locked');
  });

  it('termine un épisode ouvert avec 30 XP', async () => {
    const { store, service } = setup();
    const result = await service.complete('u', 's1e01');
    expect(store.complete).toHaveBeenCalledWith('u', 's1e01', '2026-12-03', 30);
    expect(result).toMatchObject({
      episodes: [{ status: 'done' }, { status: 'locked' }, {}, {}, {}, {}, {}],
    });
  });

  it('refuse un épisode verrouillé ou inconnu, et ignore un épisode déjà terminé', async () => {
    const { store, service } = setup([['s1e01', '2026-12-02']]);
    expect(await service.complete('u', 's1e03')).toBe('locked');
    expect(await service.complete('u', 's9e01')).toBeNull();
    expect(await service.complete('u', 's1e01')).toMatchObject({ episodes: expect.any(Array) });
    expect(store.complete).not.toHaveBeenCalled();
  });
});
