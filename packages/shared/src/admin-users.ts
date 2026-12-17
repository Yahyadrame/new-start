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
};

export type AdminUsersPage = { items: AdminUserItem[]; nextCursor: string | null; total: number };
