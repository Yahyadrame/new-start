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
  episodes: number;
};
