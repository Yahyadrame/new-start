import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { statusItemSchema, type StatusItemInput } from '@newstart/shared';
import { parseCsv, type ExpressionRow, type WordRow } from './noyau.js';

export type StatusItemRow = StatusItemInput & { hash: string };

/** Empreinte anti-doublon : le même titre et texte anglais pour la même cible n'entre qu'une fois. */
export function statusHash(item: StatusItemInput): string {
  const key = [
    item.kind,
    item.topicSlug,
    item.agentSlug,
    item.level,
    item.headline,
    item.bodyEn,
  ].map((v) => v?.toLowerCase());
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

/** Les fichiers CSV déposés dans `data/statuts/`, ajoutés à la banque par le seed. */
export function readStatusFiles(dir: string): StatusItemRow[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.csv'))
    .sort((a, b) => a.localeCompare(b))
    .flatMap((name) => toStatusItems(readFileSync(join(dir, name), 'utf8')));
}

// Contacts qui reprennent les expressions d'une scène ; les autres scènes servent à tous.
const SCENE_AGENTS: Readonly<Record<string, readonly string[]>> = {
  'Coloc & amis': ['jade', 'sam', 'leo'],
  'Bureau & entretien': ['emma', 'daniel'],
  Voyage: ['grant'],
  'Café & resto': ['chef-ama'],
  Romance: ['maya', 'kofi'],
};

/** Les contenus déjà dans `data/` : mots, expressions et accent tonique. */
export function seedStatusItems(words: WordRow[], expressions: ExpressionRow[]): StatusItemRow[] {
  const item = (
    kind: StatusItemInput['kind'],
    headline: string,
    bodyEn: string,
    bodyFr: string,
    agentSlug: string | null = null,
  ): StatusItemRow => {
    const parsed = statusItemSchema.parse({
      kind,
      topicSlug: null,
      agentSlug,
      level: null,
      headline,
      bodyEn,
      bodyFr,
    });
    return { ...parsed, hash: statusHash(parsed) };
  };
  return [
    ...words.map((w) => item('WORD', 'Mot du jour', w.text, w.translation)),
    ...words
      .filter((w) => w.stress)
      .map((w) =>
        item(
          'PRONUNCIATION',
          'Prononciation',
          w.stress ?? '',
          `« ${w.text} » : appuyez sur la syllabe en majuscules.`,
        ),
      ),
    ...expressions.map((e) => {
      const agents = SCENE_AGENTS[e.sceneType] ?? [];
      return item(
        'EXPRESSION',
        `${e.text} : ${e.meaningFr}`,
        e.example ?? e.text,
        e.exampleFr ?? e.meaningFr,
        agents[e.id % agents.length] ?? null,
      );
    }),
  ];
}

export type StatusDb = {
  statusItem: {
    createMany(args: {
      data: (StatusItemRow & { source: string; state: 'APPROVED' })[];
      skipDuplicates: true;
    }): Promise<{ count: number }>;
  };
};

/** N'ajoute que les nouveautés : ce qui a été archivé ou corrigé à la main reste tel quel. */
export async function saveStatusItems(
  db: StatusDb,
  items: StatusItemRow[],
  source: 'seed' | 'csv',
): Promise<number> {
  const data = items.map((i) => ({ ...i, source, state: 'APPROVED' as const }));
  return (await db.statusItem.createMany({ data, skipDuplicates: true })).count;
}
