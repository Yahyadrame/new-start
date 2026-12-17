import { describe, expect, it, vi } from 'vitest';
import type { AdminAiUsageService } from '../application/admin-ai-usage.js';
import { AdminAiUsageController } from './admin-ai-usage.controller.js';

describe('AdminAiUsageController', () => {
  const usage = vi.fn().mockResolvedValue({ days: [] });
  const controller = new AdminAiUsageController({ usage } as unknown as AdminAiUsageService);

  it('prend 30 jours par défaut, ou la période demandée', async () => {
    await controller.get({});
    await controller.get({ days: '7' });
    expect(usage.mock.calls).toEqual([[30], [7]]);
  });

  it('refuse une période hors limites', () => {
    expect(() => controller.get({ days: '500' })).toThrow();
  });
});
