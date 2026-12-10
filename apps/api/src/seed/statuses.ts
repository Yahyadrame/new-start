import { createHash } from 'node:crypto';
import { statusItemSchema, type StatusItemInput } from '@newstart/shared';
import { parseCsv } from './noyau.js';

export type StatusItemRow = StatusItemInput & { hash: string };

/** Empreinte anti-doublon : le même texte anglais pour la même cible n'entre qu'une fois. */
export function statusHash(item: StatusItemInput): string {
  const key = [item.kind, item.topicSlug, item.agentSlug, item.level, item.bodyEn.toLowerCase()];
  return createHash('sha256').update(JSON.stringify(key)).digest('hex');
}

/** Colonnes : kind,topic,agent,level,headline,bodyEn,bodyFr (première ligne = titres). */
export function toStatusItems(csv: string): StatusItemRow[] {
  const items = new Map<string, StatusItemRow>();
  parseCsv(csv).forEach((fields, index) => {
    const [kind, topicSlug, agentSlug, level, headline, bodyEn, bodyFr] = fields;
    const row = { kind, topicSlug, agentSlug, level, headline, bodyEn, bodyFr };
    const parsed = statusItemSchema.safeParse(row);
    if (fields.length !== 7 || !parsed.success) {
      const column = parsed.error?.issues[0]?.path.join('.') ?? 'nombre de colonnes';
      throw new Error(`Statuts : entrée ${index + 1} invalide (${column})`);
    }
    const hash = statusHash(parsed.data);
    items.set(hash, { ...parsed.data, hash });
  });
  return [...items.values()];
}
