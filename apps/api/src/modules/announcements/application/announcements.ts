import { HttpException } from '@nestjs/common';
import type {
  AdminAnnouncementItem,
  AnnouncementFeed,
  AnnouncementInput,
  AnnouncementItem,
} from '@newstart/shared';

import type { AdminJournal } from '../../../shared/journal/admin-journal.js';

export const ANNOUNCEMENTS_STORE = Symbol('ANNOUNCEMENTS_STORE');

export interface AnnouncementsStore {
  /** Les annonces dont la période couvre `now`, la plus récente d'abord. */
  active(now: Date): Promise<AnnouncementItem[]>;
  /** Toutes les annonces, la plus récente d'abord. */
  all(): Promise<AdminAnnouncementItem[]>;
  /** L'annonce la plus récente en cours qui passe par la bannière. */
  banner(now: Date): Promise<AnnouncementItem | null>;
  /** Compte une vue (une par personne) ; faux si l'annonce n'existe pas. */
  addView(announcementId: string, userId: string): Promise<boolean>;
  create(input: AnnouncementInput): Promise<AnnouncementItem>;
  /** Faux si l'annonce n'existe pas. */
  update(id: string, input: AnnouncementInput): Promise<boolean>;
  /** Le titre de l'annonce supprimée, ou null si elle n'existe pas. */
  remove(id: string): Promise<string | null>;
  /** Dernière lecture du fil, ou la création du compte s'il n'a jamais été ouvert. */
  readSince(userId: string): Promise<Date>;
  markRead(userId: string, at: Date): Promise<void>;
}

const invalid = (message: string) => new HttpException({ code: 'VALIDATION_ERROR', message }, 400);
const notFound = () =>
  new HttpException({ code: 'NOT_FOUND', message: 'Cette annonce est introuvable.' }, 404);
const endsBefore = ({ endsAt }: AnnouncementInput, start: Date) =>
  !!endsAt && new Date(endsAt) <= start;

export class AnnouncementsService {
  constructor(
    private readonly store: AnnouncementsStore,
    private readonly journal: Pick<AdminJournal, 'record'>,
  ) {}

  private note(adminId: string, what: string, title: string, id: string) {
    return this.journal.record(adminId, 'announcement', `Annonce « ${title} » ${what}`, id);
  }

  active(now = new Date()) {
    return this.store.active(now);
  }

  all() {
    return this.store.all();
  }

  /** Le fil du compte officiel : les annonces en cours, la plus ancienne d'abord. */
  async feed(userId: string, now = new Date()): Promise<AnnouncementFeed> {
    const [newestFirst, since] = await Promise.all([
      this.store.active(now),
      this.store.readSince(userId),
    ]);
    const status = newestFirst.filter((a) => a.channels.includes('status'));
    return {
      items: [...status].reverse(),
      unread: status.filter((a) => new Date(a.startsAt) > since).length,
    };
  }

  banner(now = new Date()) {
    return this.store.banner(now);
  }

  async view(userId: string, id: string): Promise<void> {
    if (!(await this.store.addView(id, userId))) throw notFound();
  }

  markRead(userId: string, now = new Date()) {
    return this.store.markRead(userId, now);
  }

  async create(adminId: string, input: AnnouncementInput) {
    const now = new Date();
    const start = input.startsAt ? new Date(input.startsAt) : now;
    if (endsBefore(input, start > now ? start : now)) {
      throw invalid('La fin doit être dans le futur, après le début.');
    }
    const item = await this.store.create(input);
    await this.note(adminId, 'publiée', input.title, item.id);
    return item;
  }

  /** Une fin passée est acceptée : c'est la façon de terminer une annonce. */
  async update(adminId: string, id: string, input: AnnouncementInput): Promise<void> {
    const start = input.startsAt ? new Date(input.startsAt) : new Date();
    if (endsBefore(input, start)) throw invalid('La fin doit être après le début.');
    if (!(await this.store.update(id, input))) throw notFound();
    await this.note(adminId, 'modifiée', input.title, id);
  }

  async remove(adminId: string, id: string): Promise<void> {
    const title = await this.store.remove(id);
    if (title === null) throw notFound();
    await this.note(adminId, 'supprimée', title, id);
  }
}
