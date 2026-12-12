import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { toExpressions, toWords } from './noyau.js';
import {
  archiveSeedItems,
  COMMON_WORDS,
  commonWordHashes,
  readStatusFiles,
  saveStatusItems,
  seedStatusItems,
  toStatusItems,
} from './statuses.js';

const head = 'kind,topic,agent,level,headline,bodyEn,bodyFr\n';
const line = 'TIP,food,,B1,Tip,"Say please, always.","Dis toujours s’il te plaît."\n';

describe('toStatusItems', () => {
  it('lit le fichier et écarte les doublons', () => {
    const items = toStatusItems(head + line + line.replace('Say', 'SAY'));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ topicSlug: 'food', agentSlug: null, level: 'B1' });
    expect(items[0]?.hash).toHaveLength(64);
  });

  it('garde deux entrées quand la cible change', () => {
    expect(toStatusItems(head + line + line.replace('B1', 'A2'))).toHaveLength(2);
  });

  it('désigne l’entrée et la colonne en erreur', () => {
    expect(() => toStatusItems(head + line.replace('B1', 'Z9'))).toThrow(
      'entrée 1 invalide (level)',
    );
    expect(() => toStatusItems(`${head}${line.trim()},de trop\n`)).toThrow('nombre de colonnes');
  });
});

const data = (name: string) => readFileSync(`../../data/${name}`, 'utf8');

describe('seedStatusItems', () => {
  const items = seedStatusItems(
    toWords(data('mots.csv'), data('accents.csv')),
    toExpressions(data('expressions.csv'), data('exemples.csv')),
  );
  const of = (kind: string) => items.filter((i) => i.kind === kind);

  it('transforme tout `data/` en contenus valides et sans doublon', () => {
    expect([of('WORD').length, of('PRONUNCIATION').length, of('EXPRESSION').length]).toEqual([
      900, 386, 399,
    ]);
    expect(new Set(items.map((i) => i.hash)).size).toBe(items.length);
  });

  it('écarte les 100 mots les plus courants, avec leur prononciation', () => {
    const words = toWords(data('mots.csv'), data('accents.csv'));
    const top = [...words].sort((a, b) => b.frequency - a.frequency).slice(0, COMMON_WORDS);
    const texts = new Set(of('WORD').map((i) => i.bodyEn));
    expect(top.some((w) => texts.has(w.text))).toBe(false);
    expect(of('WORD')).toHaveLength(words.length - COMMON_WORDS);
    const hashes = new Set(items.map((i) => i.hash));
    expect(commonWordHashes(words).some((h) => hashes.has(h))).toBe(false);
    expect(commonWordHashes(words).length).toBeGreaterThanOrEqual(COMMON_WORDS);
  });

  it('confie les scènes à leurs contacts, le reste à tous', () => {
    const agents = new Set(of('EXPRESSION').map((i) => i.agentSlug));
    expect([...agents].sort()).toEqual(
      [null, 'chef-ama', 'daniel', 'emma', 'grant', 'jade', 'kofi', 'leo', 'maya', 'sam'].sort(),
    );
  });
});

describe('saveStatusItems', () => {
  it('publie les nouveautés et laisse les doublons en place', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 1 });
    const items = toStatusItems(head + line);
    await expect(saveStatusItems({ statusItem: { createMany } }, items, 'csv')).resolves.toBe(1);
    expect(createMany).toHaveBeenCalledWith({
      data: [{ ...items[0], source: 'csv', state: 'APPROVED' }],
      skipDuplicates: true,
    });
  });

  it('peut enregistrer des brouillons venus de l’IA', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 1 });
    const items = toStatusItems(head + line);
    await saveStatusItems({ statusItem: { createMany } }, items, 'ai', 'DRAFT');
    expect(createMany.mock.calls[0]?.[0].data[0]).toMatchObject({ source: 'ai', state: 'DRAFT' });
  });
});

describe('readStatusFiles', () => {
  it('lit les seuls fichiers CSV du dossier, dans l’ordre des noms', () => {
    const dir = mkdtempSync(join(tmpdir(), 'statuts-'));
    writeFileSync(join(dir, 'b.csv'), head + line.replace('B1', 'A2'));
    writeFileSync(join(dir, 'a.csv'), head + line);
    writeFileSync(join(dir, 'notes.md'), 'pas un contenu');
    expect(readStatusFiles(dir).map((i) => i.level)).toEqual(['B1', 'A2']);
    rmSync(dir, { recursive: true });
  });

  it('accepte le dossier du dépôt', () => {
    expect(() => readStatusFiles('../../data/statuts')).not.toThrow();
  });
});

describe('commande db:seed', () => {
  it('construit `shared` avant le seed, que cd-staging lance sur un dépôt neuf', () => {
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(scripts['db:seed']).toMatch(/@newstart\/shared build.*prisma db seed/);
  });
});

describe('archiveSeedItems', () => {
  it("n'archive que les contenus du seed encore validés", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 3 });
    await expect(archiveSeedItems({ statusItem: { updateMany } }, ['h1', 'h2'])).resolves.toBe(3);
    expect(updateMany).toHaveBeenCalledWith({
      where: { hash: { in: ['h1', 'h2'] }, source: 'seed', state: 'APPROVED' },
      data: { state: 'ARCHIVED' },
    });
  });
});
