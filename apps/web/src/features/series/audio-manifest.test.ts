import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './audio-manifest.json';
import mouths from './audio-mouths.json';
import words from './audio-words.json';

describe('liste des voix préparées', () => {
  it('chaque entrée a son fichier dans public/', () => {
    const missing = Object.values(manifest as Record<string, string>).filter(
      (file) => !existsSync(join(process.cwd(), 'public', file)),
    );
    expect(missing).toEqual([]);
  });

  // Une voix enregistrée mais absente de la liste n'est jamais jouée.
  it('chaque fichier de public/audio est dans la liste', () => {
    const listed = new Set(Object.values(manifest as Record<string, string>));
    const orphans = readdirSync(join(process.cwd(), 'public', 'audio'), { recursive: true })
      .map((file) => `/audio/${String(file)}`)
      .filter((file) => file.endsWith('.mp3') && !listed.has(file));
    expect(orphans).toEqual([]);
  });

  // Sans ses heures, une voix s'allume au jugé : relancer `audio:timings`.
  it('chaque voix a une heure par mot', () => {
    const times = words as Record<string, number[] | undefined>;
    const wrong = Object.keys(manifest).filter(
      (text) => times[text]?.length !== text.split(/\s+/).filter(Boolean).length,
    );
    expect(wrong).toEqual([]);
  });

  it('chaque voix a sa piste de bouche', () => {
    const tracks = mouths as Record<string, string | undefined>;
    expect(Object.keys(manifest).filter((text) => !tracks[text])).toEqual([]);
  });
});
