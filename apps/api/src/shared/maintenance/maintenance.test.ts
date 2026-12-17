import { describe, expect, it, vi } from 'vitest';
import { MaintenanceService, type MaintenanceStore } from './maintenance.js';
import { maintenanceGate } from './maintenance-gate.js';

const fakeStore = (initial = false): MaintenanceStore & { reads: number } => {
  let value = initial;
  return {
    reads: 0,
    async read() {
      this.reads += 1;
      return value;
    },
    async write(v) {
      value = v;
    },
  };
};

describe('MaintenanceService', () => {
  it('garde la valeur 5 s puis relit la base', async () => {
    let t = 0;
    const store = fakeStore();
    const svc = new MaintenanceService(store, () => t);
    await svc.isOn();
    await svc.isOn();
    expect(store.reads).toBe(1);
    t = 5_001;
    await svc.isOn();
    expect(store.reads).toBe(2);
  });

  it('applique tout de suite un changement fait sur cette instance', async () => {
    const svc = new MaintenanceService(fakeStore(), () => 0);
    expect(await svc.isOn()).toBe(false);
    await svc.set(true);
    expect(await svc.isOn()).toBe(true);
  });
});

describe('maintenanceGate', () => {
  const run = async (path: string, isOn: () => Promise<boolean>) => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const next = vi.fn();
    await maintenanceGate(isOn)({ path }, { status }, next);
    return { json, status, next };
  };

  it('laisse tout passer hors maintenance', async () => {
    const r = await run('/messages', async () => false);
    expect(r.next).toHaveBeenCalled();
  });

  it('répond 503 MAINTENANCE aux routes des élèves', async () => {
    const r = await run('/messages', async () => true);
    expect(r.next).not.toHaveBeenCalled();
    expect(r.status).toHaveBeenCalledWith(503);
    expect(r.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'MAINTENANCE' }));
  });

  it.each(['/health', '/maintenance', '/auth/refresh', '/admin/settings/maintenance', '/me'])(
    'laisse %s ouvert',
    async (path) => {
      const r = await run(path, async () => true);
      expect(r.next).toHaveBeenCalled();
    },
  );

  it('garde /me/stats fermé : seul /me exact reste ouvert', async () => {
    const r = await run('/me/stats', async () => true);
    expect(r.status).toHaveBeenCalledWith(503);
  });

  it('ne confond pas /administrator avec /admin', async () => {
    const r = await run('/administrator', async () => true);
    expect(r.status).toHaveBeenCalledWith(503);
  });

  it("laisse passer si l'état est illisible", async () => {
    const r = await run('/messages', async () => {
      throw new Error('base coupée');
    });
    expect(r.next).toHaveBeenCalled();
  });
});
