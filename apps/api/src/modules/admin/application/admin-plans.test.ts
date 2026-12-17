import { describe, expect, it, vi } from 'vitest';
import { AdminPlansService } from './admin-plans.js';

describe('AdminPlansService', () => {
  it('rend les offres du magasin', async () => {
    const plans = [
      { code: 'monthly', nameFr: 'Mensuel', periodDays: 30, renews: true, prices: [] },
    ];
    const all = vi.fn().mockResolvedValue(plans);
    expect(await new AdminPlansService({ all }).list()).toEqual(plans);
  });
});
