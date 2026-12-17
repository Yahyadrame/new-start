import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const KEY = 'maintenance';
const TTL_MS = 5_000;

export interface MaintenanceStore {
  read(): Promise<boolean>;
  write(enabled: boolean): Promise<void>;
}

@Injectable()
export class PrismaMaintenanceStore implements MaintenanceStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async read() {
    const row = await this.db.appSetting.findUnique({ where: { key: KEY } });
    return row?.value === 'on';
  }

  async write(enabled: boolean) {
    const value = enabled ? 'on' : 'off';
    await this.db.appSetting.upsert({
      where: { key: KEY },
      create: { key: KEY, value },
      update: { value },
    });
  }
}

/**
 * Mode maintenance : lu en base, gardé 5 s en mémoire pour ne pas peser sur chaque requête.
 * ponytail: cache propre à chaque instance, donc 5 s de décalage au plus entre instances.
 */
export class MaintenanceService {
  private cached: { enabled: boolean; until: number } | null = null;

  constructor(
    private readonly store: MaintenanceStore,
    private readonly now: () => number = Date.now,
  ) {}

  async isOn(): Promise<boolean> {
    const t = this.now();
    if (this.cached && this.cached.until > t) return this.cached.enabled;
    const enabled = await this.store.read();
    this.cached = { enabled, until: t + TTL_MS };
    return enabled;
  }

  async set(enabled: boolean) {
    await this.store.write(enabled);
    this.cached = { enabled, until: this.now() + TTL_MS };
  }
}
