import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdminStatusesError,
  fetchAdminLog,
  fetchAdminStatuses,
  generateStatuses,
  importStatuses,
  setStatusItemState,
  setStatusItemsState,
} from './admin-statuses-api';

afterEach(() => vi.unstubAllGlobals());
const ok = (body: unknown = {}) => vi.fn().mockResolvedValue({ ok: true, json: async () => body });
const fail = (status: number, body?: unknown) =>
  vi.fn().mockResolvedValue({ ok: false, status, json: async () => body });
const auth = { authorization: 'Bearer tok' };

describe('fetchAdminStatuses', () => {
  it('envoie la page, l’état et la recherche', async () => {
    const fetchMock = ok({ items: [], total: 0, counts: {} });
    vi.stubGlobal('fetch', fetchMock);
    await fetchAdminStatuses('tok', { state: 'DRAFT', q: 'tip top', page: 2 });
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses?page=2&state=DRAFT&q=tip+top', {
      headers: auth,
    });
  });

  it('n’envoie ni état ni recherche quand il n’y en a pas', async () => {
    const fetchMock = ok();
    vi.stubGlobal('fetch', fetchMock);
    await fetchAdminStatuses('tok', { page: 1 });
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses?page=1', { headers: auth });
  });

  it('lève AdminStatusesError avec le code HTTP', async () => {
    vi.stubGlobal('fetch', fail(403));
    await expect(fetchAdminStatuses('tok', { page: 1 })).rejects.toMatchObject({ status: 403 });
  });
});

describe('fetchAdminLog', () => {
  it('lit le journal', async () => {
    const fetchMock = ok([{ id: 'l1' }]);
    vi.stubGlobal('fetch', fetchMock);
    expect(await fetchAdminLog('tok')).toEqual([{ id: 'l1' }]);
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses/log', { headers: auth });
  });
});

describe('importStatuses', () => {
  it('envoie le texte du fichier en text/csv', async () => {
    const fetchMock = ok({ read: 2, added: 1 });
    vi.stubGlobal('fetch', fetchMock);
    expect(await importStatuses('tok', 'a,b')).toEqual({ read: 2, added: 1 });
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses/import', {
      method: 'POST',
      headers: { ...auth, 'content-type': 'text/csv' },
      body: 'a,b',
    });
  });

  it('garde le message de l’API quand le fichier est refusé', async () => {
    vi.stubGlobal(
      'fetch',
      fail(400, { code: 'INVALID_CSV', message: 'entrée 2 invalide (level)' }),
    );
    const error = await importStatuses('tok', 'x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AdminStatusesError);
    expect(error).toMatchObject({ status: 400, detail: 'entrée 2 invalide (level)' });
  });

  it('lève quand même si la réponse d’erreur n’est pas du JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => {
          throw new Error('pas du json');
        },
      }),
    );
    await expect(importStatuses('tok', 'x')).rejects.toMatchObject({
      status: 502,
      detail: undefined,
    });
  });
});

describe('setStatusItemState', () => {
  it('envoie le nouvel état en PATCH', async () => {
    const fetchMock = ok();
    vi.stubGlobal('fetch', fetchMock);
    await setStatusItemState('tok', 'i1', 'ARCHIVED');
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses/i1', {
      method: 'PATCH',
      headers: { ...auth, 'content-type': 'application/json' },
      body: '{"state":"ARCHIVED"}',
    });
  });

  it('lève quand l’API refuse', async () => {
    vi.stubGlobal('fetch', fail(404));
    await expect(setStatusItemState('tok', 'i1', 'ARCHIVED')).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('setStatusItemsState', () => {
  it('envoie les identifiants et l’état en un seul PATCH', async () => {
    const fetchMock = ok({ updated: 2 });
    vi.stubGlobal('fetch', fetchMock);
    expect(await setStatusItemsState('tok', ['i1', 'i2'], 'APPROVED')).toEqual({ updated: 2 });
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses', {
      method: 'PATCH',
      headers: { ...auth, 'content-type': 'application/json' },
      body: '{"ids":["i1","i2"],"state":"APPROVED"}',
    });
  });

  it('lève quand l’API refuse', async () => {
    vi.stubGlobal('fetch', fail(400));
    await expect(setStatusItemsState('tok', ['i1'], 'APPROVED')).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('generateStatuses', () => {
  const input = { kind: 'WORD', topicSlug: 'tech', level: 'B1', count: 5 } as const;

  it('envoie la demande en JSON et rend le résultat', async () => {
    const fetchMock = ok({ asked: 5, kept: 4, added: 4 });
    vi.stubGlobal('fetch', fetchMock);
    expect(await generateStatuses('tok', input)).toEqual({ asked: 5, kept: 4, added: 4 });
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/statuses/generate', {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  });

  it('garde le message de l’API quand l’IA est indisponible', async () => {
    vi.stubGlobal('fetch', fail(503, { message: 'Aucun fournisseur IA n’est configuré.' }));
    await expect(generateStatuses('tok', input)).rejects.toMatchObject({
      status: 503,
      detail: 'Aucun fournisseur IA n’est configuré.',
    });
  });
});
