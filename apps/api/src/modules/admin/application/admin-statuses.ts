import { HttpException } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  type AdminLogItem,
  type AdminStatusesPage,
  type AdminStatusesQuery,
  type StatusCounts,
  type StatusState,
} from '@newstart/shared';
import { toStatusItems, type StatusItemRow } from '../../../seed/statuses.js';

export const ADMIN_STATUSES_STORE = Symbol('ADMIN_STATUSES_STORE');
export const PAGE_SIZE = ADMIN_PAGE_SIZE;
export const LOG_LIMIT = 50;

export interface AdminStatusesStore {
  counts(): Promise<StatusCounts>;
  list(args: {
    state?: StatusState | undefined;
    q?: string | undefined;
    skip: number;
    take: number;
  }): Promise<Pick<AdminStatusesPage, 'items' | 'total'>>;
  /** Ajoute les nouveautés, validées d'office ; rend combien sont nouvelles. */
  add(items: StatusItemRow[]): Promise<number>;
  /** Ajoute des brouillons (source « ai ») ; rend combien sont nouveaux. */
  addDrafts(items: StatusItemRow[]): Promise<number>;
  /** Faux si l'entrée n'existe pas. */
  setState(id: string, state: StatusState): Promise<boolean>;
  /** Change l'état de plusieurs entrées ; rend combien existent. */
  setStates(ids: string[], state: StatusState): Promise<number>;
  log(userId: string, action: AdminLogItem['action'], detail: string): Promise<void>;
  recentLogs(limit: number): Promise<AdminLogItem[]>;
}

const invalid = (message: string) => new HttpException({ code: 'INVALID_CSV', message }, 400);

export class AdminStatusesService {
  constructor(private readonly store: AdminStatusesStore) {}

  async list(query: AdminStatusesQuery): Promise<AdminStatusesPage> {
    const [counts, page] = await Promise.all([
      this.store.counts(),
      this.store.list({
        state: query.state,
        q: query.q || undefined,
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return { ...page, counts };
  }

  /** Lit le fichier d'un coup : une seule ligne invalide, et rien n'est ajouté. */
  async importCsv(adminId: string, csv: unknown): Promise<{ read: number; added: number }> {
    if (typeof csv !== 'string' || csv.trim() === '') {
      throw invalid('Le fichier est vide ou n’est pas un CSV (envoyez-le en text/csv).');
    }
    let items: StatusItemRow[];
    try {
      items = toStatusItems(csv);
    } catch (error) {
      throw invalid(error instanceof Error ? error.message : 'Fichier illisible.');
    }
    if (items.length === 0) throw invalid('Le fichier ne contient aucune entrée.');
    const added = await this.store.add(items);
    await this.store.log(adminId, 'import', `${added} ajoutées sur ${items.length} lues`);
    return { read: items.length, added };
  }

  async setState(adminId: string, id: string, state: StatusState): Promise<void> {
    if (!(await this.store.setState(id, state))) {
      throw new HttpException({ code: 'NOT_FOUND', message: 'Cette entrée est introuvable.' }, 404);
    }
    await this.store.log(adminId, 'state', `${id} : ${state}`);
  }

  /** Relecture par lots : le même état pour plusieurs entrées, noté en une seule ligne de journal. */
  async setStates(
    adminId: string,
    ids: string[],
    state: StatusState,
  ): Promise<{ updated: number }> {
    const updated = await this.store.setStates(ids, state);
    await this.store.log(adminId, 'state', `${updated} entrées : ${state}`);
    return { updated };
  }

  logs(): Promise<AdminLogItem[]> {
    return this.store.recentLogs(LOG_LIMIT);
  }
}
