import type { PushSender } from '../../../shared/push/push.js';
import { localDay } from '../../../shared/progress/streak.js';
import type { PushSubscriptionsStore } from './push-subscriptions.js';
import { reminderDue, type ReminderState } from '../../../shared/notifications/reminder.js';

export const REMINDERS_STORE = Symbol('REMINDERS_STORE');

export type ReminderCandidate = ReminderState & { userId: string };

/** Port de stockage des rappels. */
export interface RemindersStore {
  /** Les personnes qui ont choisi une heure de rappel. */
  candidates(): Promise<ReminderCandidate[]>;
  /** Écrit le rappel du jour ; rend false s'il existe déjà (clé unique personne + jour). */
  record(userId: string, day: string, title: string, body: string): Promise<boolean>;
}

export const REMINDER_TITLE = 'Kiki te fait signe';
/** Le rappel reste une invitation : ni reproche, ni série à sauver (NS-809). */
export const REMINDER_BODIES = [
  'Deux minutes d’anglais, ça te dit ?',
  'Une nouvelle expression t’attend.',
  'L’épisode du jour est prêt quand tu veux.',
] as const;

/** Un message par jour, à tour de rôle. */
export const reminderBody = (day: string): string =>
  REMINDER_BODIES[(Date.parse(day) / 86_400_000) % REMINDER_BODIES.length] ?? REMINDER_BODIES[0];

/** Où envoyer le push : l'adaptateur et la liste des appareils. Sans lui, le rappel reste dans l'écran Notifications. */
export type ReminderPush = { sender: PushSender; subscriptions: PushSubscriptionsStore };

export const REMINDER_URL = '/notifications';

export class SendReminders {
  constructor(
    private readonly store: RemindersStore,
    private readonly push?: ReminderPush,
  ) {}

  /** Écrit les rappels dus à `now` et rend leur nombre. Peut tourner aussi souvent qu'on veut : un seul rappel par jour. */
  async execute(now: Date): Promise<number> {
    let sent = 0;
    for (const c of await this.store.candidates()) {
      if (!reminderDue(c, now)) continue;
      const day = localDay(now, c.timezone);
      const body = reminderBody(day);
      if (await this.store.record(c.userId, day, REMINDER_TITLE, body)) {
        sent += 1;
        await this.pushTo(c.userId, body);
      }
    }
    return sent;
  }

  // ponytail: un push `failed` n'est pas réessayé (le rappel du jour est déjà écrit) ; ajouter une file si ça arrive souvent.
  private async pushTo(userId: string, body: string): Promise<void> {
    if (!this.push) return;
    const payload = { title: REMINDER_TITLE, body, url: REMINDER_URL };
    for (const subscription of await this.push.subscriptions.forUser(userId)) {
      const result = await this.push.sender.send(subscription, payload);
      if (result === 'gone') await this.push.subscriptions.remove(subscription.endpoint);
    }
  }
}
