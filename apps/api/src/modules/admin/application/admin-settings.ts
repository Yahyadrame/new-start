import type { AdminAdminItem, AdminLimits } from '@newstart/shared';
import { CONTACT_ORDER, maskContact } from '../../../shared/mask.js';

export const ADMIN_SETTINGS_STORE = Symbol('ADMIN_SETTINGS_STORE');
export const ADMIN_SETTINGS_LIMITS = Symbol('ADMIN_SETTINGS_LIMITS');

export interface AdminSettingsRow {
  id: string;
  firstName: string;
  identities: { provider: string; subject: string }[];
  adminTotp: { confirmedAt: Date | null } | null;
}

export interface AdminSettingsStore {
  admins(): Promise<AdminSettingsRow[]>;
}

/** Limites et administrateurs, en lecture : les valeurs vivent dans l'environnement du serveur. */
export class AdminSettingsService {
  constructor(
    private readonly store: AdminSettingsStore,
    private readonly limits: AdminLimits,
  ) {}

  getLimits(): AdminLimits {
    return this.limits;
  }

  async admins(): Promise<AdminAdminItem[]> {
    const rows = await this.store.admins();
    return rows.map((row) => {
      const identity = CONTACT_ORDER.map((p) => row.identities.find((i) => i.provider === p)).find(
        Boolean,
      );
      return {
        id: row.id,
        firstName: row.firstName,
        contact: identity ? maskContact(identity.provider, identity.subject) : null,
        twoFactorEnabled: !!row.adminTotp?.confirmedAt,
      };
    });
  }
}
