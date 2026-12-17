import { z } from 'zod';
import type { CEFR_LEVELS } from './level-test.js';

type Cefr = (typeof CEFR_LEVELS)[number];

/** `GET /admin/users` : `q` est un e-mail ou un numéro exact ; `cursor` reprend après un compte. */
export const adminUsersQuery = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  cursor: z.uuid().optional(),
});

export type AdminUsersQuery = z.infer<typeof adminUsersQuery>;

/** Une ligne de la liste : identifiants masqués, jamais de contenu de message. */
export type AdminUserItem = {
  id: string;
  /** « a•••@gmail.com » ou « +221•••••67 » ; null si le compte n'a aucun identifiant. */
  contact: string | null;
  level: Cefr;
  lastActiveDay: string | null; // AAAA-MM-JJ
  createdAt: string;
  /** Compte suspendu par l'équipe : il ne peut plus se connecter. */
  suspended: boolean;
};

/** `GET /admin/users/:id` : le profil et l'activité des 30 derniers jours, sans aucun contenu de message. */
export type AdminUserProfile = AdminUserItem & {
  goal: string;
  locale: string;
  countryCode: string | null;
  ageBracket: '18-' | '19-25' | '26-35' | '36+' | 'unknown';
  xp: number;
  streakDays: number;
  consents: { voice: boolean; photo: boolean; sms: boolean };
  paused: boolean;
  /** Un objet par jour d'activité, du plus ancien au plus récent. */
  days: { day: string; messages: number; games: number; spokenSeconds: number }[];
};

export type AdminUsersPage = {
  items: AdminUserItem[];
  nextCursor: string | null;
  total: number;
  /** Comptes suspendus parmi tous les inscrits. */
  suspended: number;
};
