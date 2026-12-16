import type { AdminStatsDay, AdminStatsOverview } from '@newstart/shared';
import { localDay } from '../../../shared/progress/streak.js';

export const ADMIN_STATS_STORE = Symbol('ADMIN_STATS_STORE');

/** Des compteurs seulement : aucune donnée personnelle ne sort de ce port. */
export interface AdminStatsStore {
  totalUsers(): Promise<number>;
  activeSince(from: Date): Promise<number>;
  signups(from: Date): Promise<Date[]>;
  activity(from: Date): Promise<{ day: Date; active: number; messages: number }[]>;
  episodes(from: Date): Promise<{ day: Date; count: number }[]>;
}

const key = (date: Date) => localDay(date, 'UTC');

/** Minuit UTC du premier des `days` derniers jours, aujourd'hui compris. */
const firstDay = (days: number, now: Date) =>
  new Date(Date.parse(`${key(now)}T00:00:00Z`) - (days - 1) * 86_400_000);

export class AdminStatsService {
  constructor(private readonly store: AdminStatsStore) {}

  async overview(now = new Date()): Promise<AdminStatsOverview> {
    const active = (days: number) => this.store.activeSince(firstDay(days, now));
    const [users, activeDay, activeWeek, activeMonth] = await Promise.all([
      this.store.totalUsers(),
      active(1),
      active(7),
      active(30),
    ]);
    return { users, activeDay, activeWeek, activeMonth };
  }

  async daily(days: number, now = new Date()): Promise<AdminStatsDay[]> {
    const from = firstDay(days, now);
    const [signups, activity, episodes] = await Promise.all([
      this.store.signups(from),
      this.store.activity(from),
      this.store.episodes(from),
    ]);
    const series = new Map<string, AdminStatsDay>();
    for (let i = 0; i < days; i++) {
      const day = key(new Date(from.getTime() + i * 86_400_000));
      series.set(day, { day, signups: 0, active: 0, messages: 0, episodes: 0 });
    }
    for (const createdAt of signups) {
      const row = series.get(key(createdAt));
      if (row) row.signups++;
    }
    for (const { day, active, messages } of activity) {
      const row = series.get(key(day));
      if (row) Object.assign(row, { active, messages });
    }
    for (const { day, count } of episodes) {
      const row = series.get(key(day));
      if (row) row.episodes = count;
    }
    return [...series.values()];
  }
}
