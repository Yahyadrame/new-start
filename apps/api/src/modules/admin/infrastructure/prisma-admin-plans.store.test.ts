import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminPlansStore } from './prisma-admin-plans.store.js';

describe('PrismaAdminPlansStore', () => {
  it('lit les offres dans l’ordre d’affichage avec tous leurs prix', async () => {
    const findMany = vi.fn().mockResolvedValue([{ code: 'monthly' }]);
    const store = new PrismaAdminPlansStore({ plan: { findMany } } as unknown as PrismaService);
    expect(await store.all()).toEqual([{ code: 'monthly' }]);
    const query = findMany.mock.calls[0]?.[0];
    expect(query.orderBy).toEqual({ position: 'asc' });
    expect(Object.keys(query.select.prices.select).sort()).toEqual(['amountMinor', 'currency']);
  });
});
