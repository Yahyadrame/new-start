import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { PrismaTwoFactorStore } from './prisma-two-factor.store.js';

const row = {
  secret: 's',
  confirmedAt: null,
  failures: 0,
  lockedUntil: null,
  lastStep: 0,
  verifiedUntil: null,
};

describe('PrismaTwoFactorStore', () => {
  it('lit, écrit et efface la ligne du compte', async () => {
    const adminTotp = {
      findUnique: vi.fn().mockResolvedValue(row),
      upsert: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    };
    const store = new PrismaTwoFactorStore({ adminTotp } as unknown as PrismaService);
    expect(await store.get('u1')).toBe(row);
    await store.put('u1', row);
    await store.remove('u1');
    expect(adminTotp.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      create: { userId: 'u1', ...row },
      update: row,
    });
    expect(adminTotp.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1' } });
  });
});
