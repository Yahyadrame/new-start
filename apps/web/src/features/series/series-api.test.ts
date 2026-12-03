import { afterEach, describe, expect, it, vi } from 'vitest';
import { completeEpisode, fetchSeries } from './series-api';

const body = { episodes: [{ id: 's1e01', status: 'done' }] };
const stub = (res: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue(res);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => vi.unstubAllGlobals());

describe('series-api', () => {
  it('lit les états avec le jeton', async () => {
    const fetchMock = stub({ ok: true, json: async () => body });
    expect(await fetchSeries('tok')).toEqual({ s1e01: 'done' });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/series/s1');
    expect(fetchMock.mock.calls[0]?.[1].headers.authorization).toBe('Bearer tok');
  });

  it('envoie l’épisode terminé', async () => {
    const fetchMock = stub({ ok: true, json: async () => body });
    await completeEpisode('tok', 's1e01');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/episodes/s1e01/progress',
      expect.objectContaining({ method: 'POST', body: '{"step":"done"}' }),
    );
  });

  it('refuse une réponse en erreur', async () => {
    stub({ ok: false, status: 403 });
    await expect(completeEpisode('tok', 's1e02')).rejects.toThrow('series 403');
  });
});
