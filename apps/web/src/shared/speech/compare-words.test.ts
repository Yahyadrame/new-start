import { describe, expect, it } from 'vitest';
import { compareWords } from './compare-words';

const missed = (expected: string, heard: string, name?: string) =>
  compareWords(expected, heard, name)
    .filter((w) => !w.recognized)
    .map((w) => w.word);

describe('compareWords', () => {
  it('ignore majuscules, ponctuation et apostrophes typographiques', () =>
    expect(missed("You're new here, right?", 'you’re NEW here right')).toEqual([]));
  it('signale le mot manquant', () =>
    expect(missed("You're new here, right?", "You're new, right?")).toEqual(['here,']));
  it('un mot en trop ne décale pas le reste', () =>
    expect(missed('Nice to meet you', 'nice uh to meet you')).toEqual([]));
  it("respecte l'ordre", () => expect(missed('meet you', 'you meet')).toHaveLength(1));
  it('ne marque jamais le prénom', () => expect(missed("I'm Awa.", "I'm Eva", 'Awa')).toEqual([]));
  it('un signe isolé ne compte pas', () => expect(missed('Wait — what?', 'wait what')).toEqual([]));
  it('rien entendu : tout est signalé', () =>
    expect(missed('Hi there', '')).toEqual(['Hi', 'there']));
});
