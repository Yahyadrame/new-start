import { describe, expect, it, vi } from 'vitest';
import type { AdminMaintenanceService } from '../application/admin-maintenance.js';
import type { AdminSettingsService } from '../application/admin-settings.js';
import { AdminSettingsController } from './admin-settings.controller.js';

describe('AdminSettingsController', () => {
  it('rend les limites et les administrateurs', async () => {
    const service = {
      getLimits: vi.fn().mockReturnValue({ messagesPerDay: 60 }),
      admins: vi.fn().mockResolvedValue([{ id: 'a' }]),
    } as unknown as AdminSettingsService;
    const controller = new AdminSettingsController(service, {} as AdminMaintenanceService);
    expect(controller.limits()).toEqual({ messagesPerDay: 60 });
    expect(await controller.admins()).toEqual([{ id: 'a' }]);
  });

  it("lit l'état de la maintenance et le change avec un corps valide", async () => {
    const maintenance = {
      get: vi.fn().mockResolvedValue({ enabled: false }),
      set: vi.fn().mockResolvedValue({ enabled: true }),
    } as unknown as AdminMaintenanceService;
    const controller = new AdminSettingsController({} as AdminSettingsService, maintenance);
    expect(await controller.getMaintenance()).toEqual({ enabled: false });
    expect(await controller.setMaintenance('adm', { enabled: true })).toEqual({ enabled: true });
    expect(maintenance.set).toHaveBeenCalledWith('adm', true);
  });

  it('refuse un corps qui ne dit pas oui ou non', () => {
    const controller = new AdminSettingsController(
      {} as AdminSettingsService,
      {} as AdminMaintenanceService,
    );
    expect(() => controller.setMaintenance('adm', { enabled: 'peut-être' })).toThrow();
  });
});
