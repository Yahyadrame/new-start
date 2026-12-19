import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaSurprisesStore } from './prisma-surprises.store.js';

const make = (surprise: Record<string, unknown>) =>
  new PrismaSurprisesStore({ surprise } as unknown as PrismaService);
const input = { expression: 'No worries', meaningFr: 'M', example: 'E', exampleFr: 'F' };

describe('PrismaSurprisesStore', () => {
  it('rend la liste dans l’ordre de création', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await make({ findMany }).all();
    expect(findMany.mock.calls[0]?.[0].orderBy).toEqual([{ createdAt: 'asc' }, { id: 'asc' }]);
  });

  it('crée l’expression', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'n', ...input });
    expect(await make({ create }).create(input)).toMatchObject({ id: 'n' });
  });

  it('dit si la modification a touché une ligne', async () => {
    const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValue({ count: 0 });
    const s = make({ updateMany });
    expect(await s.update('a', input)).toBe(true);
    expect(await s.update('z', input)).toBe(false);
  });

  it('rend l’expression supprimée, ou null', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce({ expression: 'Old' }).mockResolvedValue(null);
    const s = make({ findUnique, deleteMany: vi.fn().mockResolvedValue({ count: 1 }) });
    expect(await s.remove('a')).toBe('Old');
    expect(await s.remove('z')).toBeNull();
  });
});
