import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchStatuses, markStatusViewed, StatusesError } from './statuses-api';

afterEach(() => vi.unstubAllGlobals());

describe('fetchStatuses', () => {
  it('lit la liste avec le jeton', async () => {
    const items = [{ postId: 'p1' }];
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => items });
    vi.stubGlobal('fetch', fetchMock);
    expect(await fetchStatuses('tok')).toEqual(items);
    expect(fetchMock).toHaveBeenCalledWith('/api/statuses', {
      headers: { authorization: 'Bearer tok' },
    });
  });

  it('lève StatusesError quand l’API refuse', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    await expect(fetchStatuses('tok')).rejects.toBeInstanceOf(StatusesError);
  });
});

describe('markStatusViewed', () => {
  it('envoie un POST avec le jeton', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    await markStatusViewed('tok', 'p1');
    expect(fetchMock).toHaveBeenCalledWith('/api/statuses/p1/view', {
      method: 'POST',
      headers: { authorization: 'Bearer tok' },
    });
  });

  it('lève StatusesError quand l’API refuse', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    await expect(markStatusViewed('tok', 'p1')).rejects.toBeInstanceOf(StatusesError);
  });
});
