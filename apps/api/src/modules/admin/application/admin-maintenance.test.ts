import { describe, expect, it, vi } from 'vitest';
import { AdminMaintenanceService } from './admin-maintenance.js';

const make = (on = false) => {
  const maintenance = { isOn: vi.fn(async () => on), set: vi.fn(async () => undefined) };
  const journal = { record: vi.fn(async () => undefined) };
  return { maintenance, journal, svc: new AdminMaintenanceService(maintenance, journal) };
};

describe('AdminMaintenanceService', () => {
  it("rend l'état courant", async () => {
    expect(await make(true).svc.get()).toEqual({ enabled: true });
  });

  it("allume, puis note l'action dans le journal", async () => {
    const { svc, maintenance, journal } = make();
    expect(await svc.set('adm', true)).toEqual({ enabled: true });
    expect(maintenance.set).toHaveBeenCalledWith(true);
    expect(journal.record).toHaveBeenCalledWith('adm', 'security', 'Maintenance activée');
  });

  it('lève la maintenance et le note', async () => {
    const { svc, journal } = make(true);
    await svc.set('adm', false);
    expect(journal.record).toHaveBeenCalledWith('adm', 'security', 'Maintenance levée');
  });
});
