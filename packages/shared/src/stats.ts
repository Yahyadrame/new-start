import { z } from 'zod';

/** `GET /admin/stats/daily` : 365 jours au plus (offre gratuite de la base). */
export const adminStatsQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

/** `GET /admin/stats/overview`. Une personne active a fait au moins une action sur la période. */
export type AdminStatsOverview = {
  users: number;
  activeDay: number;
  activeWeek: number;
  activeMonth: number;
};

export type AdminStatsDay = {
  day: string; // AAAA-MM-JJ
  signups: number;
  active: number;
  messages: number;
  games: number;
  episodes: number;
};

type Returning = { users: number; returned: number };

/** `GET /admin/stats/retention` : `users` compte les inscrits dont le jour J1 ou J7 est terminé. */
export type AdminStatsRetention = {
  d1: Returning;
  d7: Returning;
  weeks: (Returning & { week: string })[]; // lundi de la semaine d'inscription, J7
};

/** `GET /admin/stats/breakdown` : nombre d'inscrits par valeur ; `episodes` = élèves ayant terminé. */
export type AdminStatsBreakdown = {
  levels: Record<string, number>;
  goals: Record<string, number>;
  locales: Record<string, number>;
  ages: Record<'18-' | '19-25' | '26-35' | '36+' | 'unknown', number>;
  episodes: Record<string, number>;
};
