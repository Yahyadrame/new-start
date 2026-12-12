import { HttpException } from '@nestjs/common';
import type { AnnouncementFeed, AnnouncementInput, AnnouncementItem } from '@newstart/shared';

export const ANNOUNCEMENTS_STORE = Symbol('ANNOUNCEMENTS_STORE');

export interface AnnouncementsStore {
  /** Les annonces dont la période couvre `now`, la plus récente d'abord. */
  active(now: Date): Promise<AnnouncementItem[]>;
  /** Toutes les annonces, la plus récente d'abord. */
  all(): Promise<AnnouncementItem[]>;
  create(input: AnnouncementInput): Promise<AnnouncementItem>;
  /** Faux si l'annonce n'existe pas. */
  remove(id: string): Promise<boolean>;
  /** Dernière lecture du fil, ou la création du compte s'il n'a jamais été ouvert. */
  readSince(userId: string): Promise<Date>;
  markRead(userId: string, at: Date): Promise<void>;
}

export class AnnouncementsService {
  constructor(private readonly store: AnnouncementsStore) {}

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
    return {
      items: [...newestFirst].reverse(),
      unread: newestFirst.filter((a) => new Date(a.startsAt) > since).length,
    };
  }

  markRead(userId: string, now = new Date()) {
    return this.store.markRead(userId, now);
  }

  async create(input: AnnouncementInput) {
    if (input.endsAt && new Date(input.endsAt) <= new Date()) {
      throw new HttpException(
        { code: 'VALIDATION_ERROR', message: 'La fin doit être dans le futur.' },
        400,
      );
    }
    return this.store.create(input);
  }

  async remove(id: string): Promise<void> {
    if (!(await this.store.remove(id))) {
      throw new HttpException(
        { code: 'NOT_FOUND', message: 'Cette annonce est introuvable.' },
        404,
      );
    }
  }
}
