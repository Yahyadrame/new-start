import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Episode } from './episodes';

const dir = new URL('../../../content/series/s1/', import.meta.url);
const episodes = readdirSync(dir)
  .sort()
  .map((file) => ({ file, json: JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as unknown }));

describe('Episode', () => {
  it('couvre les 7 jours de la semaine 1', () => {
    expect(episodes.map((e) => e.file)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `e0${n}.json`));
  });

  it.each(episodes)('accepte $file, avec un identifiant assorti au fichier', ({ file, json }) => {
    expect(Episode.parse(json).id).toBe(`s1${file.replace('.json', '')}`);
  });

  it('refuse une réplique sans traduction', () => {
    const json = episodes[0]?.json as { lines: object[] };
    const lines = [{ speaker: 'jade', en: 'Hey!' }, ...json.lines];
    expect(Episode.safeParse({ ...json, lines }).success).toBe(false);
  });

  it('refuse un personnage inconnu', () => {
    const json = episodes[0]?.json as object;
    const lines = [{ speaker: 'bob', en: 'Hey!', fr: 'Salut !' }];
    expect(Episode.safeParse({ ...json, lines }).success).toBe(false);
  });
});
