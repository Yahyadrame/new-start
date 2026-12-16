import type {
  AdminStatsBreakdown,
  AdminStatsDay,
  AdminStatsOverview,
  AdminStatsRetention,
} from '@newstart/shared';
import { localDay } from '../../../shared/progress/streak.js';

export const ADMIN_STATS_STORE = Symbol('ADMIN_STATS_STORE');

/** Des compteurs seulement : aucune donnée personnelle ne sort de ce port. */
export interface AdminStatsStore {
  totalUsers(): Promise<number>;
  activeSince(from: Date): Promise<number>;
  signups(from: Date): Promise<Date[]>;
  activity(from: Date): Promise<{ day: Date; active: number; messages: number; games: number }[]>;
  /** Les inscrits depuis `from` et leurs jours d'activité, sans rien qui les identifie. */
  cohort(from: Date): Promise<{ createdAt: Date; timezone: string; days: Date[] }[]>;
  breakdown(): Promise<Omit<AdminStatsBreakdown, 'ages'> & { birthYears: Record<string, number> }>;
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
      series.set(day, { day, signups: 0, active: 0, messages: 0, games: 0, episodes: 0 });
    }
    for (const createdAt of signups) {
      const row = series.get(key(createdAt));
      if (row) row.signups++;
    }
    for (const { day, ...counts } of activity) {
      const row = series.get(key(day));
      if (row) Object.assign(row, counts);
    }
    for (const { day, count } of episodes) {
      const row = series.get(key(day));
      if (row) row.episodes = count;
    }
    return [...series.values()];
  }

  /**
   * Retour à J1 et J7 : une action exactement N jours après le jour d'inscription.
   * Seuls les jours terminés (UTC) comptent, sinon le taux du jour serait toujours bas.
   */
  async retention(days: number, now = new Date()): Promise<AdminStatsRetention> {
    const people = await this.store.cohort(firstDay(days, now));
    const today = key(now);
    const d1 = { users: 0, returned: 0 };
    const d7 = { users: 0, returned: 0 };
    const weeks = new Map<string, { users: number; returned: number }>();
    for (const { createdAt, timezone, days: activeDays } of people) {
      const signup = Date.parse(`${localDay(createdAt, timezone)}T00:00:00Z`);
      const active = new Set(activeDays.map(key));
      const count = (n: number, ...totals: { users: number; returned: number }[]) => {
        const target = key(new Date(signup + n * 86_400_000));
        if (target >= today) return;
        for (const total of totals) {
          total.users++;
          if (active.has(target)) total.returned++;
        }
      };
      count(1, d1);
      const monday = key(new Date(signup - ((new Date(signup).getUTCDay() + 6) % 7) * 86_400_000));
      const week = weeks.get(monday) ?? { users: 0, returned: 0 };
      count(7, d7, week);
      if (week.users) weeks.set(monday, week);
    }
    return {
      d1,
      d7,
      weeks: [...weeks]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([week, totals]) => ({ week, ...totals })),
    };
  }

  async breakdown(now = new Date()): Promise<AdminStatsBreakdown> {
    const { birthYears, ...rest } = await this.store.breakdown();
    const ages = { '18-': 0, '19-25': 0, '26-35': 0, '36+': 0, unknown: 0 };
    for (const [year, count] of Object.entries(birthYears)) {
      const age = now.getUTCFullYear() - Number(year);
      const range = !year
        ? 'unknown'
        : age <= 18
          ? '18-'
          : age <= 25
            ? '19-25'
            : age <= 35
              ? '26-35'
              : '36+';
      ages[range] += count;
    }
    return { ...rest, ages };
  }
}
