import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminUsersStore } from './prisma-admin-users.store.js';

const make = () => {
  const user = { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(3) };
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
});
