import { z } from 'zod';
import { INTEREST_TOPIC } from './signup.js';

export const STATUS_KINDS = ['WORD', 'EXPRESSION', 'GRAMMAR', 'PRONUNCIATION', 'TIP'] as const;

const text = (max: number) => z.string().trim().min(1).max(max);
// Case vide dans le CSV = « pour tous ».
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? null : v), schema.nullable());

/** Une entrée de la banque des statuts (NS-406). */
export const statusItemSchema = z.object({
  kind: z.enum(STATUS_KINDS),
  topicSlug: optional(text(40)),
  agentSlug: optional(text(40)),
  level: optional(z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])),
  headline: text(80),
  bodyEn: text(280),
  bodyFr: text(280),
});

export type StatusItemInput = z.infer<typeof statusItemSchema>;

/** Un statut publié aujourd'hui par un contact, tel que `GET /statuses` le renvoie. */
export type StatusListItem = {
  postId: string;
  agent: { slug: string; name: string; initials: string; accent: string };
  kind: StatusItemInput['kind'];
  headline: string;
  bodyEn: string;
  bodyFr: string;
  /** Le jour de publication, `AAAA-MM-JJ` (UTC). */
  day: string;
  viewed: boolean;
};

export const STATUS_STATES = ['DRAFT', 'APPROVED', 'ARCHIVED'] as const;
export type StatusState = (typeof STATUS_STATES)[number];

/** Combien d'entrées par état dans la banque (écran admin). */
export type StatusCounts = Record<StatusState, number>;

/** Une entrée de la banque, telle que l'admin la lit. */
export type AdminStatusItem = StatusItemInput & {
  id: string;
  source: string;
  state: StatusState;
  /** Nom du contact ; null quand l'entrée vaut pour tous. */
  agentName: string | null;
  /** Vues cumulées des statuts publiés à partir de cette entrée. */
  views: number;
};

/** Combien d'entrées par page dans l'écran admin. */
export const ADMIN_PAGE_SIZE = 50;

/** Paramètres de `GET /admin/statuses` : un filtre d'état, une recherche, la page (50 par page). */
export const adminStatusesQuery = z.object({
  state: z.enum(STATUS_STATES).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminStatusesQuery = z.infer<typeof adminStatusesQuery>;

/** Corps de `PATCH /admin/statuses/:id`. */
export const adminStatusState = z.object({ state: z.enum(STATUS_STATES) });

/** Corps de `PATCH /admin/statuses` : le même état pour plusieurs entrées d'un coup (relecture par lots). */
export const adminStatusBatch = z.object({
  ids: z.array(z.string().uuid()).min(1).max(ADMIN_PAGE_SIZE),
  state: z.enum(STATUS_STATES),
});

export type AdminStatusesPage = { items: AdminStatusItem[]; total: number; counts: StatusCounts };

/** Une ligne du journal des actions de l'équipe. */
export type AdminLogItem = {
  id: string;
  /** Prénom de la personne, ou null si son compte n'existe plus. */
  admin: string | null;
  action: 'import' | 'state' | 'generate';
  detail: string;
  createdAt: string;
};

/** Où une annonce paraît : le fil du compte officiel, une bannière dans l'appli, une notification. */
export const ANNOUNCEMENT_CHANNELS = ['status', 'banner', 'notification'] as const;
export type AnnouncementChannel = (typeof ANNOUNCEMENT_CHANNELS)[number];

/** Le bouton facultatif d'une annonce : un libellé et une page de l'appli (chemin interne). */
export type AnnouncementButton = { label: string; path: string };

/** Une annonce de l'équipe, affichée en tête de l'onglet Statuts. */
export type AnnouncementItem = {
  id: string;
  title: string;
  body: string;
  channels: AnnouncementChannel[];
  button: AnnouncementButton | null;
  /** Début de l'affichage, ISO 8601. */
  startsAt: string;
  /** Fin de l'affichage, ISO 8601 ; `null` = jusqu'à suppression. */
  endsAt: string | null;
};

/** Une annonce vue par l'équipe : avec le nombre de personnes qui l'ont vue. */
export type AdminAnnouncementItem = AnnouncementItem & { views: number };

/** `GET /announcements/feed` : le fil du compte officiel, du plus ancien au plus récent. */
export type AnnouncementFeed = {
  items: AnnouncementItem[];
  unread: number;
};

/** Corps de `POST` et `PATCH /admin/announcements`. `startsAt` vide = tout de suite (ou inchangé), `endsAt` vide = sans fin. */
export const announcementInput = z.object({
  title: text(80),
  body: text(280),
  startsAt: z.iso.datetime().nullish(),
  endsAt: z.iso.datetime().nullish(),
  /** Absent = « status » à la création, inchangé à la modification. */
  channels: z.array(z.enum(ANNOUNCEMENT_CHANNELS)).min(1).max(3).optional(),
  /** Un chemin de l'appli (« /games »), jamais une adresse externe. */
  button: z
    .object({
      label: text(24),
      path: z
        .string()
        .regex(/^\/(?!\/)[\w\-/?=&#.]*$/)
        .max(120),
    })
    .nullish(),
});
export type AnnouncementInput = z.infer<typeof announcementInput>;

/** Les thèmes proposés pour générer des brouillons (ceux des centres d'intérêt). */
export const GENERATE_TOPICS = [...new Set(Object.values(INTEREST_TOPIC))] as [string, ...string[]];

/** Combien de brouillons au plus par génération (quota gratuit des fournisseurs IA). */
export const GENERATE_MAX = 20;

/** Corps de `POST /admin/statuses/generate`. Sans thème : contenu général. */
export const adminStatusGenerate = z.object({
  kind: z.enum(STATUS_KINDS),
  topicSlug: z.enum(GENERATE_TOPICS).nullable(),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  count: z.number().int().min(1).max(GENERATE_MAX),
});
export type AdminStatusGenerate = z.infer<typeof adminStatusGenerate>;
