import { describe, expect, it, vi } from 'vitest';
import { AnnouncementsService, type AnnouncementsStore } from './announcements.js';

const store = () =>
  ({
    active: vi.fn().mockResolvedValue([{ id: 'a' }]),
    all: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }]),
    create: vi.fn().mockResolvedValue({ id: 'n' }),
    remove: vi.fn().mockResolvedValue('Titre'),
    update: vi.fn().mockResolvedValue(true),
    readSince: vi.fn().mockResolvedValue(new Date('2026-12-10T00:00:00Z')),
    markRead: vi.fn().mockResolvedValue(undefined),
    banner: vi.fn().mockResolvedValue(null),
    addView: vi.fn().mockResolvedValue(true),
  }) satisfies AnnouncementsStore;

const journal = { record: vi.fn().mockResolvedValue(undefined) };

describe('AnnouncementsService', () => {
  it('note chaque action au journal, avec sa cible', async () => {
    journal.record.mockClear();
    const svc = new AnnouncementsService(store(), journal);
    await svc.create('a1', { title: 'T', body: 'B' });
    await svc.remove('a1', 'x1');
    expect(journal.record.mock.calls).toEqual([
      ['a1', 'announcement', 'Annonce « T » publiée', 'n'],
      ['a1', 'announcement', 'Annonce « Titre » supprimée', 'x1'],
    ]);
  });

  it('rend les annonces en cours et toutes les annonces', async () => {
    const s = store();
    const now = new Date('2026-12-12T10:00:00Z');
    const svc = new AnnouncementsService(s, journal);
    expect(await svc.active(now)).toEqual([{ id: 'a' }]);
    expect(s.active).toHaveBeenCalledWith(now);
    expect(await svc.all()).toHaveLength(2);
  });

  it('crée une annonce sans fin ou avec une fin future', async () => {
    const s = store();
    const svc = new AnnouncementsService(s, journal);
    await svc.create('a1', { title: 'Bonjour', body: 'Texte' });
    await svc.create('a1', { title: 'T', body: 'B', endsAt: '2999-01-01T00:00:00Z' });
    expect(s.create).toHaveBeenCalledTimes(2);
  });

  it('refuse une fin déjà passée', async () => {
    const s = store();
    await expect(
      new AnnouncementsService(s, journal).create('a1', {
        title: 'T',
        body: 'B',
        endsAt: '2020-01-01T00:00:00Z',
      }),
    ).rejects.toMatchObject({ status: 400 });
    expect(s.create).not.toHaveBeenCalled();
  });

  it('programme : la fin doit suivre le début', async () => {
    const s = store();
    const svc = new AnnouncementsService(s, journal);
    const input = { title: 'T', body: 'B', startsAt: '2999-02-01T00:00:00Z' };
    await expect(
      svc.create('a1', { ...input, endsAt: '2999-01-01T00:00:00Z' }),
    ).rejects.toMatchObject({
      status: 400,
    });
    await svc.create('a1', { ...input, endsAt: '2999-03-01T00:00:00Z' });
    expect(s.create).toHaveBeenCalledTimes(1);
  });

  it('modifie, y compris pour terminer ; 404 si elle n’existe pas, 400 si fin avant début', async () => {
    const s = store();
    s.update.mockResolvedValueOnce(true).mockResolvedValue(false);
    const svc = new AnnouncementsService(s, journal);
    const input = {
      title: 'T',
      body: 'B',
      startsAt: '2020-01-01T00:00:00Z',
      endsAt: '2020-02-01T00:00:00Z',
    };
    await svc.update('a1', 'a', input);
    expect(s.update).toHaveBeenCalledWith('a', input);
    await expect(svc.update('a1', 'b', input)).rejects.toMatchObject({ status: 404 });
    await expect(
      svc.update('a1', 'a', { ...input, endsAt: '2019-01-01T00:00:00Z' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('supprime, ou répond 404 si elle n’existe pas', async () => {
    const s = store();
    const svc = new AnnouncementsService(s, journal);
    await expect(svc.remove('a1', 'a')).resolves.toBeUndefined();
    s.remove.mockResolvedValue(null);
    await expect(svc.remove('a1', 'x')).rejects.toMatchObject({ status: 404 });
  });

  it('fil : la plus ancienne d’abord, non lues = parues depuis la dernière lecture', async () => {
    const s = store();
    s.active.mockResolvedValue([
      { id: 'neuve', startsAt: '2026-12-11T00:00:00.000Z', channels: ['status', 'banner'] },
      { id: 'vue', startsAt: '2026-12-09T00:00:00.000Z', channels: ['status'] },
      { id: 'bannière', startsAt: '2026-12-11T00:00:00.000Z', channels: ['banner'] },
    ]);
    const feed = await new AnnouncementsService(s, journal).feed('u1');
    expect(feed.items.map((a) => a.id)).toEqual(['vue', 'neuve']);
    expect(feed.unread).toBe(1);
    expect(s.readSince).toHaveBeenCalledWith('u1');
  });

  it('bannière : rend celle du magasin ; vue : compte une vue, 404 si l’annonce n’existe pas', async () => {
    const s = store();
    const now = new Date('2026-12-12T10:00:00Z');
    const svc = new AnnouncementsService(s, journal);
    expect(await svc.banner(now)).toBeNull();
    expect(s.banner).toHaveBeenCalledWith(now);
    await expect(svc.view('u1', 'a')).resolves.toBeUndefined();
    expect(s.addView).toHaveBeenCalledWith('a', 'u1');
    s.addView.mockResolvedValue(false);
    await expect(svc.view('u1', 'x')).rejects.toMatchObject({ status: 404 });
  });

  it('marque le fil comme lu maintenant', async () => {
    const s = store();
    const now = new Date('2026-12-12T10:00:00Z');
    await new AnnouncementsService(s, journal).markRead('u1', now);
    expect(s.markRead).toHaveBeenCalledWith('u1', now);
  });
});
