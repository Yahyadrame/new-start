import { describe, expect, it } from 'vitest';
import { SceneRequest, SceneTranslateRequest } from './scene.js';

const ai = { role: 'ai', text: 'Hi!' };
const me = (text = 'Hello') => ({ role: 'user', text });
const ok = (step: string, turns: unknown[]) => SceneRequest.safeParse({ step, turns }).success;

describe('SceneRequest', () => {
  it('accepte une réponse après l’ouverture', () => {
    expect(ok('act', [ai, me()])).toBe(true);
  });

  it('refuse une réponse vide ou trop longue', () => {
    expect(ok('act', [ai, me('   ')])).toBe(false);
    expect(ok('act', [ai, me('a'.repeat(301))])).toBe(false);
    expect(ok('act', [{ role: 'ai', text: 'a'.repeat(601) }, me()])).toBe(false);
  });

  it('exige des tours alternés, du personnage à la personne', () => {
    expect(ok('act', [ai, me(), ai])).toBe(false);
    expect(ok('act', [ai, me(), me()])).toBe(false);
    expect(ok('act', [me()])).toBe(false);
    expect(ok('act', [])).toBe(false);
  });

  it('borne le nombre de réponses selon l’étape', () => {
    expect(ok('act', Array(4).fill([ai, me()]).flat())).toBe(true);
    expect(ok('act', Array(5).fill([ai, me()]).flat())).toBe(false);
    expect(ok('free', Array(4).fill([ai, me()]).flat())).toBe(false);
  });
});

describe('SceneTranslateRequest', () => {
  it('accepte une phrase et une langue, refuse le reste', () => {
    expect(SceneTranslateRequest.parse({ text: ' Hi! ', to: 'fr' })).toEqual({
      text: 'Hi!',
      to: 'fr',
    });
    for (const bad of [
      { text: '', to: 'fr' },
      { text: 'a'.repeat(601), to: 'fr' },
      { text: 'a', to: 'es' },
    ]) {
      expect(SceneTranslateRequest.safeParse(bad).success).toBe(false);
    }
  });
});
