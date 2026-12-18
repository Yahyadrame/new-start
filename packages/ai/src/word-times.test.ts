import { describe, expect, it } from 'vitest';
import { wordStarts } from './word-times.js';

const w = (word: string, start: number, end: number) => ({ word, start, end });

describe('wordStarts', () => {
  it('donne le début de chaque mot, en millièmes de la durée du fichier', () => {
    const heard = [w('Nice', 0.2, 0.6), w('to', 0.6, 0.8), w('meet', 0.8, 1.2)];
    expect(wordStarts('Nice to meet.', heard, 2)).toEqual([100, 300, 400]);
  });

  it('reste calé quand la transcription découpe un mot autrement que le script', () => {
    const heard = [w('room', 0, 0.4), w('mate', 0.4, 0.8), w('here', 1, 1.4)];
    expect(wordStarts('Roommate here', heard, 2)).toEqual([0, 500]);
  });

  it("ne donne rien quand la transcription n'a pas de mots", () => {
    expect(wordStarts('Hi', [], 1)).toBeUndefined();
    expect(wordStarts('Hi', [w('Hi', 0, 1)], 0)).toBeUndefined();
  });
});
