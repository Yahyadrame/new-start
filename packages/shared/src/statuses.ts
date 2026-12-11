import { z } from 'zod';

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
