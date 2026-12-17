import { describe, expect, it, vi } from 'vitest';
import type { AdminSettingsService } from '../application/admin-settings.js';
import { AdminSettingsController } from './admin-settings.controller.js';

describe('AdminSettingsController', () => {
  it('rend les limites et les administrateurs', async () => {
    const service = {
      getLimits: vi.fn().mockReturnValue({ messagesPerDay: 60 }),
      admins: vi.fn().mockResolvedValue([{ id: 'a' }]),
    } as unknown as AdminSettingsService;
    const controller = new AdminSettingsController(service);
    expect(controller.limits()).toEqual({ messagesPerDay: 60 });
    expect(await controller.admins()).toEqual([{ id: 'a' }]);
  });
});
