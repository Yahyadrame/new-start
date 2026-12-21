import { z } from 'zod';

/** Les familles d'actions de l'équipe, pour filtrer le journal. */
export const ADMIN_ACTIONS = [
  'import',
  'state',
  'generate',
  'announcement',
  'surprise',
  'account',
  'contact',
  'security',
] as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[number];

/** `GET /admin/log` : la page suivante reprend après la ligne `cursor`. */
export const adminLogQuery = z.object({
  action: z.enum(ADMIN_ACTIONS).optional(),
  cursor: z.uuid().optional(),
});

export type AdminLogQuery = z.infer<typeof adminLogQuery>;

export type AdminLogEntry = {
  id: string;
  /** Prénom de la personne, ou null si son compte n'existe plus. */
  admin: string | null;
  action: AdminAction;
  detail: string;
  /** Identifiant de ce qui a été touché, quand il n'y en a qu'un. */
  target: string | null;
  createdAt: string;
};

export type AdminLogPage = { items: AdminLogEntry[]; nextCursor: string | null };
