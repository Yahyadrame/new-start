import { HttpException } from '@nestjs/common';
import type { AnnouncementInput, AnnouncementItem } from '@newstart/shared';

export const ANNOUNCEMENTS_STORE = Symbol('ANNOUNCEMENTS_STORE');

export interface AnnouncementsStore {
  /** Les annonces dont la période couvre `now`, la plus récente d'abord. */
  active(now: Date): Promise<AnnouncementItem[]>;
  /** Toutes les annonces, la plus récente d'abord. */
  all(): Promise<AnnouncementItem[]>;
  create(input: AnnouncementInput): Promise<AnnouncementItem>;
  /** Faux si l'annonce n'existe pas. */
  remove(id: string): Promise<boolean>;
}

export class AnnouncementsService {
  constructor(private readonly store: AnnouncementsStore) {}

  active(now = new Date()) {
    return this.store.active(now);
  }

  all() {
    return this.store.all();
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
