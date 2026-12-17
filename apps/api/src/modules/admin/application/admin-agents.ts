import { HttpException } from '@nestjs/common';
import type { AdminAgentsOverview } from '@newstart/shared';
import type { AdminJournal } from '../../../shared/journal/admin-journal.js';

export const ADMIN_AGENTS_STORE = Symbol('ADMIN_AGENTS_STORE');

/** Des compteurs et des fiches de contacts : aucun message n'est lu. */
export interface AdminAgentsStore {
  overview(): Promise<AdminAgentsOverview>;
  /** Le nom du contact si son état a changé, null s'il n'existe pas. */
  setActive(slug: string, isActive: boolean): Promise<string | null>;
}

export class AdminAgentsService {
  constructor(
    private readonly store: AdminAgentsStore,
    private readonly journal: Pick<AdminJournal, 'record'>,
  ) {}

  overview() {
    return this.store.overview();
  }

  async setActive(adminId: string, slug: string, isActive: boolean): Promise<void> {
    const name = await this.store.setActive(slug, isActive);
    if (name === null) {
      throw new HttpException({ code: 'NOT_FOUND', message: 'Ce contact est introuvable.' }, 404);
    }
    await this.journal.record(
      adminId,
      'contact',
      `${name} ${isActive ? 'activé' : 'désactivé'}`,
      slug,
    );
  }
}
