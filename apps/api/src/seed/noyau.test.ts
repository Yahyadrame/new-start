import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { parseCsv, seedNoyau, toExpressions, toWords } from './noyau.js';

const MOTS =
  'Rang,Mot,Traduction,Semaine,Fréquence (par million de mots)\n1,the,"le, la, les",Semaine 1,37265.1\n2,you,"tu, vous",Semaine 2,29674.2\n';
const EXPR =
  'Rang,Expression,Sens,Situation,Registre,Scène,Semaine,Fréquence\n1,You know,"tu sais ; tu vois",Gérer la conversation,Familier,Coloc & amis,Semaine 1,2485.3\n';

describe('parseCsv', () => {
  it("ignore l'en-tête, le BOM et les lignes vides", () => {
    expect(parseCsv(`${String.fromCodePoint(0xfeff)}a,b\n1,2\n\n3,4\r\n`)).toEqual([
      ['1', '2'],
      ['3', '4'],
    ]);
  });
  it('garde les virgules entre guillemets dans le même champ', () => {
    expect(parseCsv('a,b\n1,"x, y"\n')).toEqual([['1', 'x, y']]);
  });
});

describe('toWords / toExpressions', () => {
  it('convertit rang, semaine et fréquence en nombres', () => {
    expect(toWords(MOTS)[0]).toEqual({
      id: 1,
      text: 'the',
      translation: 'le, la, les',
      week: 1,
      frequency: 37265.1,
      stress: null,
    });
    expect(toExpressions(EXPR)[0]).toEqual({
      id: 1,
      text: 'You know',
      meaningFr: 'tu sais ; tu vois',
      situation: 'Gérer la conversation',
      register: 'Familier',
      sceneType: 'Coloc & amis',
      week: 1,
      frequency: 2485.3,
      example: null,
      exampleFr: null,
    });
    expect(
      toExpressions(EXPR, 'Rang,Phrase\n1,"It was late, you know, so we left."\n')[0]?.example,
    ).toBe('It was late, you know, so we left.');
  });
  it('refuse une ligne avec le mauvais nombre de colonnes', () => {
    expect(() => toWords('a,b\n1,the\n')).toThrow(
      'mots.csv : 5 colonnes attendues, 2 trouvées (the)',
    );
    expect(() => toExpressions('a,b\n1,x\n')).toThrow('expressions.csv');
  });
  it('lit les vrais fichiers du dépôt : 1 000 mots et 399 expressions, rangs uniques', () => {
    const read = (n: string) =>
      readFileSync(new URL(`../../../../data/${n}`, import.meta.url), 'utf8');
    const words = toWords(read('mots.csv'));
    const expressions = toExpressions(read('expressions.csv'));
    expect(words).toHaveLength(1000);
    expect(expressions).toHaveLength(399);
    expect(new Set(words.map((w) => w.id)).size).toBe(1000);
    expect(new Set(expressions.map((e) => e.text)).size).toBe(399);
    expect(
      [...words, ...expressions].every(
        (r) => r.week >= 1 && r.week <= 4 && Number.isFinite(r.frequency),
      ),
    ).toBe(true);
  });
});

describe('argot récent (NS-306)', () => {
  const read = readFileSync(new URL('../../../../data/expressions.csv', import.meta.url), 'utf8');
  const slang = toExpressions(read).filter((e) => e.id >= 340);
  it('ajoute 60 expressions familières de semaine 4, rangs 340 à 399', () => {
    expect(slang.map((e) => e.id)).toEqual(Array.from({ length: 60 }, (_, i) => 340 + i));
    expect(slang.every((e) => e.week === 4 && e.register === 'Familier')).toBe(true);
  });
  it('a un sens et une situation pour chaque expression', () => {
    expect(slang.every((e) => e.meaningFr && e.situation && e.sceneType)).toBe(true);
  });
});

describe("phrases d'exemple (NS-301)", () => {
  const file = (n: string) =>
    readFileSync(new URL(`../../../../data/${n}`, import.meta.url), 'utf8');
  it("donne une phrase à chaque expression, et elle contient l'expression", () => {
    const expressions = toExpressions(file('expressions.csv'), file('exemples.csv'));
    const bad = expressions.filter(
      (e) => !e.example || !e.example.toLowerCase().includes(e.text.toLowerCase()),
    );
    expect(bad.map((e) => e.text)).toEqual([]);
  });
  it('traduit chaque phrase en français', () => {
    const expressions = toExpressions(file('expressions.csv'), file('exemples.csv'));
    expect(expressions.filter((e) => !e.exampleFr).map((e) => e.id)).toEqual([]);
  });
});

describe('accent tonique des mots (NS-312)', () => {
  const file = (n: string) =>
    readFileSync(new URL(`../../../../data/${n}`, import.meta.url), 'utf8');
  it('lit la coupe en syllabes, vide pour un monosyllabe ou un mot absent', () => {
    const accents = 'Rang,Syllabes\n1,\n2,\n';
    expect(toWords(MOTS, accents).map((w) => w.stress)).toEqual([null, null]);
    const withStress = toWords(MOTS, 'Rang,Syllabes\n2,YOU-ish\n');
    expect(withStress.map((w) => w.stress)).toEqual([null, 'YOU-ish']);
  });
  it('chaque coupe de data/accents.csv reforme le mot et a une seule syllabe forte', () => {
    const words = toWords(file('mots.csv'), file('accents.csv'));
    const bad = words.filter((w) => {
      if (!w.stress) return false;
      const parts = w.stress.split('-');
      const strong = parts.filter((p) => p === p.toUpperCase() && p !== p.toLowerCase());
      return parts.join('').toLowerCase() !== w.text.toLowerCase() || strong.length !== 1;
    });
    expect(bad.map((w) => w.text)).toEqual([]);
    expect(words.filter((w) => w.stress).length).toBeGreaterThan(100);
  });
});

describe('seedNoyau', () => {
  const fakeDb = () => {
    const executeRaw = vi.fn(async () => 0);
    const db = {
      $executeRaw: executeRaw,
      $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(db)),
    };
    return { db, executeRaw };
  };
  it('envoie une requête par table, avec une colonne par tableau, dans une transaction', async () => {
    const { db, executeRaw } = fakeDb();
    const res = await seedNoyau(db as never, { mots: MOTS, expressions: EXPR });
    expect(res).toEqual({ words: 2, expressions: 1 });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(executeRaw).toHaveBeenCalledTimes(2);
    const [wordSql, ...wordArgs] = executeRaw.mock.calls[0] as unknown as [string[], ...unknown[]];
    expect(wordSql.join('?')).toContain('ON CONFLICT ("id") DO UPDATE');
    expect(wordArgs).toEqual([
      [1, 2],
      ['the', 'you'],
      ['le, la, les', 'tu, vous'],
      [1, 2],
      [37265.1, 29674.2],
      [null, null],
    ]);
    const exprArgs = (executeRaw.mock.calls[1] as unknown as [string[], ...unknown[]]).slice(1);
    expect(exprArgs).toHaveLength(10);
    expect(exprArgs[1]).toEqual(['You know']);
  });
  it('ne touche pas la base si un fichier est invalide', async () => {
    const { db, executeRaw } = fakeDb();
    await expect(seedNoyau(db as never, { mots: 'a\n1,x\n', expressions: EXPR })).rejects.toThrow(
      'mots.csv',
    );
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(executeRaw).not.toHaveBeenCalled();
  });
});
