import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAdminAnnouncements,
  updateAnnouncement,
} from './admin-announcements-api';

afterEach(() => vi.unstubAllGlobals());
const ok = (body?: unknown) => vi.fn().mockResolvedValue({ ok: true, json: async () => body });
const ko = () => vi.fn().mockResolvedValue({ ok: false, status: 403 });

describe('announcements admin api', () => {
  it('lit la liste avec le jeton', async () => {
    const f = ok([{ id: 'a' }]);
    vi.stubGlobal('fetch', f);
    expect(await fetchAdminAnnouncements('tok')).toEqual([{ id: 'a' }]);
    expect(f).toHaveBeenCalledWith('/api/admin/announcements', {
      headers: { authorization: 'Bearer tok' },
    });
  });

  it('crée en JSON', async () => {
    const f = ok({ id: 'n' });
    vi.stubGlobal('fetch', f);
    await createAnnouncement('tok', { title: 'T', body: 'B', endsAt: null });
    expect(f).toHaveBeenCalledWith('/api/admin/announcements', {
      method: 'POST',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'T', body: 'B', endsAt: null }),
    });
  });

  it('supprime par identifiant', async () => {
    const f = ok();
    vi.stubGlobal('fetch', f);
    await deleteAnnouncement('tok', 'a1');
    expect(f).toHaveBeenCalledWith('/api/admin/announcements/a1', {
      method: 'DELETE',
      headers: { authorization: 'Bearer tok' },
    });
  });

  it('modifie par identifiant', async () => {
    const f = ok();
    vi.stubGlobal('fetch', f);
    await updateAnnouncement('tok', 'a1', { title: 'T', body: 'B' });
    expect(f).toHaveBeenCalledWith('/api/admin/announcements/a1', {
      method: 'PATCH',
      headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
      body: '{"title":"T","body":"B"}',
    });
  });

  it('lève une erreur quand l’API refuse', async () => {
    vi.stubGlobal('fetch', ko());
    await expect(fetchAdminAnnouncements('t')).rejects.toThrow();
    await expect(createAnnouncement('t', { title: 'T', body: 'B' })).rejects.toThrow();
    await expect(deleteAnnouncement('t', 'a')).rejects.toThrow();
    await expect(updateAnnouncement('t', 'a', { title: 'T', body: 'B' })).rejects.toThrow();
  });
});
