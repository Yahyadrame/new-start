import type { AdminPlan } from '@newstart/shared';

export const ADMIN_PLANS_STORE = Symbol('ADMIN_PLANS_STORE');

/** Les offres et leurs prix, en lecture. Les prix vivent en base, jamais dans le code. */
export interface AdminPlansStore {
  /** Dans l'ordre d'affichage, avec tous les prix. */
  all(): Promise<AdminPlan[]>;
}

export class AdminPlansService {
  constructor(private readonly store: AdminPlansStore) {}

  list() {
    return this.store.all();
  }
}
