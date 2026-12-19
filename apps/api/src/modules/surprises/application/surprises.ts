import { HttpException } from '@nestjs/common';
import type { SurpriseInput, SurpriseItem } from '@newstart/shared';

import type { AdminJournal } from '../../../shared/journal/admin-journal.js';

export const SURPRISES_STORE = Symbol('SURPRISES_STORE');

export interface SurprisesStore {
  /** Toutes les expressions, dans leur ordre de création. */
  all(): Promise<SurpriseItem[]>;
  create(input: SurpriseInput): Promise<SurpriseItem>;
  /** Faux si l'expression n'existe pas. */
  update(id: string, input: SurpriseInput): Promise<boolean>;
  /** L'expression supprimée, ou null si elle n'existe pas. */
  remove(id: string): Promise<string | null>;
}

const notFound = () =>
  new HttpException({ code: 'NOT_FOUND', message: 'Cette expression est introuvable.' }, 404);
const DAY_MS = 86_400_000;

export class SurprisesService {
  constructor(
    private readonly store: SurprisesStore,
    private readonly journal: Pick<AdminJournal, 'record'>,
  ) {}

  private note(adminId: string, what: string, expression: string, id: string) {
    return this.journal.record(adminId, 'surprise', `Expression « ${expression} » ${what}`, id);
  }

  all() {
    return this.store.all();
  }

  /** La même pour tout le monde, une par jour (UTC), en boucle ; null si la liste est vide. */
  async today(now = new Date()): Promise<{ surprise: SurpriseItem | null }> {
    const items = await this.store.all();
    return { surprise: items[Math.floor(now.getTime() / DAY_MS) % items.length] ?? null };
  }

  async create(adminId: string, input: SurpriseInput) {
    const item = await this.store.create(input);
    await this.note(adminId, 'ajoutée', input.expression, item.id);
    return item;
  }

  async update(adminId: string, id: string, input: SurpriseInput): Promise<void> {
    if (!(await this.store.update(id, input))) throw notFound();
    await this.note(adminId, 'modifiée', input.expression, id);
  }

  async remove(adminId: string, id: string): Promise<void> {
    const expression = await this.store.remove(id);
    if (expression === null) throw notFound();
    await this.note(adminId, 'supprimée', expression, id);
  }
}
