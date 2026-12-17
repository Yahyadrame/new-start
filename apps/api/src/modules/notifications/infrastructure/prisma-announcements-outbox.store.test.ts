import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAnnouncementsOutbox } from './prisma-announcements-outbox.store.js';

const make = () => {
  const db = {
    announcement: {
      findMany: vi.fn().mockResolvedValue([
        { id: 'a1', title: 'T', body: 'B', buttonPath: '/games' },
        { id: 'a2', title: 'T2', body: 'B2', buttonPath: null },
      ]),
      updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValue({ count: 0 }),
    },
    user: { findMany: vi.fn().mockResolvedValue([{ id: 'u1' }, { id: 'u2' }]) },
    notificationLog: { createMany: vi.fn().mockResolvedValue({ count: 2 }) },
  };
  return { db, store: new PrismaAnnouncementsOutbox(db as unknown as PrismaService) };
};

describe('PrismaAnnouncementsOutbox', () => {
  it('réserve les annonces dues, et laisse à l’autre instance celles qu’elle a déjà prises', async () => {
    const { db, store } = make();
    const now = new Date('2026-12-17T10:00:00Z');
    expect(await store.claimDue(now)).toEqual([
      { id: 'a1', title: 'T', body: 'B', path: '/games' },
    ]);
    expect(db.announcement.findMany.mock.calls[0]?.[0].where).toEqual({
      channels: { has: 'notification' },
      notifiedAt: null,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    });
    expect(db.announcement.updateMany).toHaveBeenCalledWith({
      where: { id: 'a1', notifiedAt: null },
      data: { notifiedAt: now },
    });
  });

  it('lit les comptes non suspendus après le curseur, par identifiant', async () => {
    const { db, store } = make();
    expect(await store.userBatch('u0', 200)).toEqual(['u1', 'u2']);
    expect(db.user.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { suspendedAt: null, id: { gt: 'u0' } },
      orderBy: { id: 'asc' },
      take: 200,
    });
    await store.userBatch(null, 200);
    expect(db.user.findMany.mock.calls[1]?.[0].where).toEqual({ suspendedAt: null });
  });

  it('écrit une notification par compte, sans doublon', async () => {
    const { db, store } = make();
    const n = await store.record({ id: 'a1', title: 'T', body: 'B', path: null }, ['u1', 'u2']);
    expect(n).toBe(2);
    expect(db.notificationLog.createMany).toHaveBeenCalledWith({
      data: [
        { userId: 'u1', kind: 'announcement', day: 'a1', title: 'T', body: 'B' },
        { userId: 'u2', kind: 'announcement', day: 'a1', title: 'T', body: 'B' },
      ],
      skipDuplicates: true,
    });
  });
});
