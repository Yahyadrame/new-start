import type { PushSender } from '../../../shared/push/push.js';
import type { PushSubscriptionsStore } from './push-subscriptions.js';
import { REMINDER_URL, type ReminderPush } from './send-reminders.js';

export const ANNOUNCEMENTS_OUTBOX = Symbol('ANNOUNCEMENTS_OUTBOX');

export type DueAnnouncement = { id: string; title: string; body: string; path: string | null };

/** Port de stockage de l'envoi des annonces : une annonce n'est envoyée qu'une fois. */
export interface AnnouncementsOutbox {
  /** Les annonces à envoyer, déjà réservées : une autre instance ne les reprend pas. */
  claimDue(now: Date): Promise<DueAnnouncement[]>;
  /** Les comptes actifs qui suivent `after`, par identifiant. */
  userBatch(after: string | null, take: number): Promise<string[]>;
  /** Écrit la notification pour chaque compte ; rend le nombre créé (un doublon est ignoré). */
  record(announcement: DueAnnouncement, userIds: string[]): Promise<number>;
}

export const BATCH_SIZE = 200;

/** Envoie les annonces du canal notification, par lots : l'écran Notifications, puis le push si l'appareil l'accepte. */
export class SendAnnouncements {
  constructor(
    private readonly outbox: AnnouncementsOutbox,
    private readonly push?: ReminderPush,
  ) {}

  /** Rend le nombre de notifications écrites. */
  async execute(now: Date): Promise<number> {
    let written = 0;
    for (const announcement of await this.outbox.claimDue(now)) {
      let after: string | null = null;
      for (;;) {
        const ids = await this.outbox.userBatch(after, BATCH_SIZE);
        if (!ids.length) break;
        written += await this.outbox.record(announcement, ids);
        if (this.push) await this.pushAll(this.push, announcement, ids);
        after = ids.at(-1) ?? null;
        if (ids.length < BATCH_SIZE) break;
      }
    }
    return written;
  }

  // ponytail: un push `failed` n'est pas réessayé (l'annonce est déjà marquée envoyée) ; ajouter une file si ça arrive souvent.
  private async pushAll(
    push: { sender: PushSender; subscriptions: PushSubscriptionsStore },
    announcement: DueAnnouncement,
    userIds: string[],
  ) {
    const payload = {
      title: announcement.title,
      body: announcement.body,
      url: announcement.path ?? REMINDER_URL,
    };
    for (const userId of userIds) {
      for (const subscription of await push.subscriptions.forUser(userId)) {
        const result = await push.sender.send(subscription, payload);
        if (result === 'gone') await push.subscriptions.remove(subscription.endpoint);
      }
    }
  }
}
