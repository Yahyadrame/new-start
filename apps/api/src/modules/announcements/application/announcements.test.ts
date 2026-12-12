import { describe, expect, it, vi } from 'vitest';
import { AnnouncementsService, type AnnouncementsStore } from './announcements.js';

const store = () =>
  ({
    active: vi.fn().mockResolvedValue([{ id: 'a' }]),
    all: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }]),
    create: vi.fn().mockResolvedValue({ id: 'n' }),
    remove: vi.fn().mockResolvedValue(true),
  }) satisfies AnnouncementsStore;

describe('AnnouncementsService', () => {
  it('rend les annonces en cours et toutes les annonces', async () => {
    const s = store();
    const now = new Date('2026-12-12T10:00:00Z');
    const svc = new AnnouncementsService(s);
    expect(await svc.active(now)).toEqual([{ id: 'a' }]);
    expect(s.active).toHaveBeenCalledWith(now);
    expect(await svc.all()).toHaveLength(2);
  });

  it('crée une annonce sans fin ou avec une fin future', async () => {
    const s = store();
    const svc = new AnnouncementsService(s);
    await svc.create({ title: 'Bonjour', body: 'Texte' });
    await svc.create({ title: 'T', body: 'B', endsAt: '2999-01-01T00:00:00Z' });
    expect(s.create).toHaveBeenCalledTimes(2);
  });

  it('refuse une fin déjà passée', async () => {
    const s = store();
    await expect(
      new AnnouncementsService(s).create({ title: 'T', body: 'B', endsAt: '2020-01-01T00:00:00Z' }),
    ).rejects.toMatchObject({ status: 400 });
    expect(s.create).not.toHaveBeenCalled();
  });

  it('supprime, ou répond 404 si elle n’existe pas', async () => {
    const s = store();
    const svc = new AnnouncementsService(s);
    await expect(svc.remove('a')).resolves.toBeUndefined();
    s.remove.mockResolvedValue(false);
    await expect(svc.remove('x')).rejects.toMatchObject({ status: 404 });
  });
});
