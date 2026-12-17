import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminUsersStore } from './prisma-admin-users.store.js';

const make = () => {
  const user = {
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(3),
  };
  return { user, store: new PrismaAdminUsersStore({ user } as unknown as PrismaService) };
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
    ]);
  });

  it('cherche par identifiant exact et compte les comptes', async () => {
    const { user, store } = make();
    await store.find('a@b.c');
    expect(user.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { identities: { some: { subject: 'a@b.c' } } },
    });
    expect(await store.count()).toBe(3);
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
});
