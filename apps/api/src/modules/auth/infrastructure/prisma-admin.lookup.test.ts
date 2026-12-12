import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminLookup } from './prisma-admin.lookup.js';

const lookup = (user: { role: string } | null) => {
  const findUnique = vi.fn().mockResolvedValue(user);
  return {
    findUnique,
    lookup: new PrismaAdminLookup({ user: { findUnique } } as unknown as PrismaService),
  };
};

describe('PrismaAdminLookup', () => {
  it('reconnaît un administrateur', async () => {
    const { lookup: l, findUnique } = lookup({ role: 'ADMIN' });
    expect(await l.isAdmin('u1')).toBe(true);
    expect(findUnique).toHaveBeenCalledWith({ where: { id: 'u1' }, select: { role: true } });
  });

  it('refuse un compte ordinaire ou inconnu', async () => {
    expect(await lookup({ role: 'USER' }).lookup.isAdmin('u1')).toBe(false);
    expect(await lookup(null).lookup.isAdmin('u1')).toBe(false);
  });
});
