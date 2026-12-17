import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminUsersStore } from './prisma-admin-users.store.js';

const make = () => {
  const user = {
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(3),
    update: vi.fn().mockResolvedValue({}),
  };
  const refreshToken = { updateMany: vi.fn().mockResolvedValue({}) };
  const db = {
    user,
    refreshToken,
    $transaction: (run: (tx: object) => unknown) => run({ user, refreshToken }),
  };
  return { user, refreshToken, store: new PrismaAdminUsersStore(db as unknown as PrismaService) };
};

describe('PrismaAdminUsersStore', () => {
  it('lit une ligne de plus que la page, après le curseur, sans rien d’autre que les comptes', async () => {
    const { user, store } = make();
    await store.list(30, 'c1');
    await store.list(30, undefined);
    const [first, second] = user.findMany.mock.calls.map(([args]) => args);
    expect(first).toMatchObject({ take: 31, cursor: { id: 'c1' }, skip: 1 });
    expect(second).not.toHaveProperty('cursor');
    expect(Object.keys(first.select).sort()).toEqual([
      'createdAt',
      'id',
      'identities',
      'lastActiveDay',
      'level',
      'suspendedAt',
    ]);
  });

  it('cherche par identifiant exact et compte les comptes', async () => {
    const { user, store } = make();
    await store.find('a@b.c');
    expect(user.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { identities: { some: { subject: 'a@b.c' } } },
    });
    expect(await store.count()).toBe(3);
    await store.countSuspended();
    expect(user.count).toHaveBeenLastCalledWith({ where: { suspendedAt: { not: null } } });
  });

  it('ne lit que des champs du compte et ses compteurs : aucun contenu', async () => {
    const { user, store } = make();
    const since = new Date('2026-11-17T00:00:00Z');
    await store.profile('u1', since);
    const args = user.findUnique.mock.calls[0]?.[0];
    expect(args.where).toEqual({ id: 'u1' });
    expect(Object.keys(args.select).sort()).toEqual([
      'activities',
      'birthYear',
      'countryCode',
      'createdAt',
      'goal',
      'id',
      'identities',
      'lastActiveDay',
      'level',
      'locale',
      'pausedUntil',
      'photoConsentAt',
      'smsOptIn',
      'streakDays',
      'suspendedAt',
      'voiceConsentAt',
      'xp',
    ]);
    for (const forbidden of [
      'conversations',
      'notebook',
      'reviewCards',
      'levelAnswers',
      'avatar',
    ]) {
      expect(args.select).not.toHaveProperty(forbidden);
    }
    expect(args.select.activities.where).toEqual({ day: { gte: since } });
  });

  it('suspend : met la date et révoque les sessions ouvertes', async () => {
    const { user, refreshToken, store } = make();
    user.findUnique.mockResolvedValue({ role: 'USER' });
    const at = new Date('2026-12-17T10:00:00Z');
    expect(await store.setSuspended('u1', at)).toBe('done');
    expect(user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { suspendedAt: at } });
    expect(refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', revokedAt: null },
      data: { revokedAt: at },
    });
  });

  it('réactive sans toucher aux jetons', async () => {
    const { user, refreshToken, store } = make();
    user.findUnique.mockResolvedValue({ role: 'USER' });
    expect(await store.setSuspended('u1', null)).toBe('done');
    expect(user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { suspendedAt: null } });
    expect(refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('refuse un compte de l’équipe ou inconnu, sans rien écrire', async () => {
    const { user, store } = make();
    user.findUnique.mockResolvedValueOnce({ role: 'ADMIN' }).mockResolvedValueOnce(null);
    expect(await store.setSuspended('boss', new Date())).toBe('admin');
    expect(await store.setSuspended('x', new Date())).toBe('missing');
    expect(user.update).not.toHaveBeenCalled();
  });
});
