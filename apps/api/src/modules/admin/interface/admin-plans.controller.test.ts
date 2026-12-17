import { describe, expect, it, vi } from 'vitest';
import type { AdminPlansService } from '../application/admin-plans.js';
import { AdminPlansController } from './admin-plans.controller.js';

describe('AdminPlansController', () => {
  it('rend les offres', async () => {
    const list = vi.fn().mockResolvedValue([{ code: 'monthly' }]);
    expect(await new AdminPlansController({ list } as unknown as AdminPlansService).list()).toEqual(
      [{ code: 'monthly' }],
    );
  });
});
