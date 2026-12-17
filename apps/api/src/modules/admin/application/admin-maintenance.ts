import type { AdminMaintenance } from '@newstart/shared';
import type { AdminJournal } from '../../../shared/journal/admin-journal.js';
import type { MaintenanceService } from '../../../shared/maintenance/maintenance.js';

export class AdminMaintenanceService {
  constructor(
    private readonly maintenance: Pick<MaintenanceService, 'isOn' | 'set'>,
    private readonly journal: Pick<AdminJournal, 'record'>,
  ) {}

  async get(): Promise<AdminMaintenance> {
    return { enabled: await this.maintenance.isOn() };
  }

  async set(adminId: string, enabled: boolean): Promise<AdminMaintenance> {
    await this.maintenance.set(enabled);
    await this.journal.record(
      adminId,
      'security',
      enabled ? 'Maintenance activée' : 'Maintenance levée',
    );
    return { enabled };
  }
}
