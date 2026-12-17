import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { TwoFactor } from '../../../shared/two-factor/two-factor.js';
import { PrismaAdminLookup } from './prisma-admin.lookup.js';

const twoFactor = {
  isCleared: vi.fn().mockResolvedValue(true),
  status: vi.fn().mockResolvedValue({ enabled: true }),
} as unknown as TwoFactor;
const lookup = (user: { role: string } | null) => {
  const findUnique = vi.fn().mockResolvedValue(user);
  return {
    findUnique,
    lookup: new PrismaAdminLookup({ user: { findUnique } } as unknown as PrismaService, twoFactor),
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

  it('demande à la double authentification si le compte peut entrer', async () => {
    expect(await lookup(null).lookup.twoFactorCleared('u1')).toBe(true);
    expect(twoFactor.isCleared).toHaveBeenCalledWith('u1');
  });

  it('dit si la double authentification est active', async () => {
    expect(await lookup(null).lookup.twoFactorEnrolled('u1')).toBe(true);
  });
});
