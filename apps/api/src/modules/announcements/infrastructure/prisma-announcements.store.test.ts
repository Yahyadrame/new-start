import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAnnouncementsStore } from './prisma-announcements.store.js';

const make = (announcement: Record<string, unknown>) =>
  new PrismaAnnouncementsStore({ announcement } as unknown as PrismaService);
const row = {
  id: 'a',
  title: 'T',
  body: 'B',
  startsAt: new Date('2026-12-12T08:00:00Z'),
  endsAt: null,
};

describe('PrismaAnnouncementsStore', () => {
  it('active : filtre sur la période et rend des dates ISO', async () => {
    const findMany = vi.fn().mockResolvedValue([row]);
    const now = new Date('2026-12-12T10:00:00Z');
    const out = await make({ findMany }).active(now);
    expect(out).toEqual([
      { id: 'a', title: 'T', body: 'B', startsAt: '2026-12-12T08:00:00.000Z', endsAt: null },
    ]);
    expect(findMany.mock.calls[0]?.[0].where).toEqual({
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    });
  });

  it('all : tout, la plus récente d’abord', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValue([{ ...row, endsAt: new Date('2027-01-01T00:00:00Z') }]);
    const out = await make({ findMany }).all();
    expect(out[0]?.endsAt).toBe('2027-01-01T00:00:00.000Z');
    expect(findMany.mock.calls[0]?.[0].orderBy).toEqual({ startsAt: 'desc' });
  });

  it('create : convertit la fin en date, ou null', async () => {
    const create = vi.fn().mockResolvedValue(row);
    const store = make({ create });
    await store.create({ title: 'T', body: 'B', endsAt: '2027-01-01T00:00:00Z' });
    await store.create({ title: 'T', body: 'B' });
    expect(create.mock.calls[0]?.[0].data.endsAt).toEqual(new Date('2027-01-01T00:00:00Z'));
    expect(create.mock.calls[1]?.[0].data.endsAt).toBeNull();
  });

  it('create et update : écrivent le début quand il est donné', async () => {
    const create = vi.fn().mockResolvedValue(row);
    const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValue({ count: 0 });
    const store = make({ create, updateMany });
    const startsAt = '2027-01-01T00:00:00Z';
    await store.create({ title: 'T', body: 'B', startsAt });
    expect(create.mock.calls[0]?.[0].data.startsAt).toEqual(new Date(startsAt));
    expect(await store.update('a', { title: 'T2', body: 'B', startsAt })).toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'a' },
      data: { title: 'T2', body: 'B', startsAt: new Date(startsAt), endsAt: null },
    });
    expect(await store.update('x', { title: 'T', body: 'B' })).toBe(false);
  });

  it('remove : rend le titre seulement si une ligne a été supprimée', async () => {
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce({ title: 'Titre' })
      .mockResolvedValueOnce({ title: 'Titre' })
      .mockResolvedValueOnce(null);
    const deleteMany = vi
      .fn()
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const store = make({ findUnique, deleteMany });
    expect(await store.remove('a')).toBe('Titre');
    expect(await store.remove('b')).toBeNull();
    expect(await store.remove('c')).toBeNull();
  });

  it('readSince : la dernière lecture, sinon la création du compte', async () => {
    const createdAt = new Date('2026-12-01T00:00:00Z');
    const read = new Date('2026-12-05T00:00:00Z');
    const findUniqueOrThrow = vi
      .fn()
      .mockResolvedValueOnce({ announcementsReadAt: null, createdAt })
      .mockResolvedValueOnce({ announcementsReadAt: read, createdAt });
    const s = new PrismaAnnouncementsStore({
      user: { findUniqueOrThrow },
    } as unknown as PrismaService);
    expect(await s.readSince('u1')).toEqual(createdAt);
    expect(await s.readSince('u1')).toEqual(read);
  });

  it('markRead : écrit la date sur le compte', async () => {
    const update = vi.fn().mockResolvedValue({});
    const at = new Date('2026-12-12T10:00:00Z');
    await new PrismaAnnouncementsStore({ user: { update } } as unknown as PrismaService).markRead(
      'u1',
      at,
    );
    expect(update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { announcementsReadAt: at } });
  });
});
