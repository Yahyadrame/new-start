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

/** Les mots les plus courants (« the », « have »…) ne méritent pas un statut : on les écarte. */
export const COMMON_WORDS = 100;

const commonWords = (words: WordRow[]): WordRow[] =>
  [...words].sort((a, b) => b.frequency - a.frequency).slice(0, COMMON_WORDS);

const makeItem = (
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

const wordItems = (words: WordRow[]): StatusItemRow[] => [
  ...words.map((w) => makeItem('WORD', 'Mot du jour', w.text, w.translation)),
  ...words
    .filter((w) => w.stress)
    .map((w) =>
      makeItem(
        'PRONUNCIATION',
        'Prononciation',
        w.stress ?? '',
        `« ${w.text} » : appuyez sur la syllabe en majuscules.`,
      ),
    ),
];

/** Empreintes des contenus des mots courants : ceux déjà en base doivent être archivés. */
export const commonWordHashes = (words: WordRow[]): string[] =>
  wordItems(commonWords(words)).map((i) => i.hash);

/** Les contenus déjà dans `data/` : mots (sans les plus courants), expressions et accent tonique. */
export function seedStatusItems(words: WordRow[], expressions: ExpressionRow[]): StatusItemRow[] {
  const common = new Set(commonWords(words).map((w) => w.id));
  return [
    ...wordItems(words.filter((w) => !common.has(w.id))),
    ...expressions.map((e) => {
      const agents = SCENE_AGENTS[e.sceneType] ?? [];
      return makeItem(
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
      data: (StatusItemRow & { source: string; state: 'APPROVED' | 'DRAFT' })[];
      skipDuplicates: true;
    }): Promise<{ count: number }>;
  };
};

/** N'ajoute que les nouveautés : ce qui a été archivé ou corrigé à la main reste tel quel. */
export async function saveStatusItems(
  db: StatusDb,
  items: StatusItemRow[],
  source: 'seed' | 'csv' | 'admin' | 'ai',
  state: 'APPROVED' | 'DRAFT' = 'APPROVED',
): Promise<number> {
  const data = items.map((i) => ({ ...i, source, state }));
  return (await db.statusItem.createMany({ data, skipDuplicates: true })).count;
}

/** Archive les contenus venus du seed qui ne doivent plus être publiés ; ceux relus à la main restent. */
export async function archiveSeedItems(
  db: { statusItem: { updateMany(args: object): Promise<{ count: number }> } },
  hashes: string[],
): Promise<number> {
  const where = { hash: { in: hashes }, source: 'seed', state: 'APPROVED' };
  return (await db.statusItem.updateMany({ where, data: { state: 'ARCHIVED' } })).count;
}
