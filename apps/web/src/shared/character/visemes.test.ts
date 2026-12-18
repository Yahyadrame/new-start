import { describe, expect, it } from 'vitest';
import { mouthAt, timeLine, trackMouth, wordAt, type Timeline } from './visemes';

function word(tl: Timeline, i: number) {
  const w = tl.words[i];
  if (!w) throw new Error('mot manquant');
  return w;
}

describe('timeLine', () => {
  it('donne à chaque mot un créneau, plus long pour un mot long', () => {
    const tl = timeLine('Hi coffee');
    expect(tl.words).toHaveLength(2);
    expect(word(tl, 1).t0).toBeGreaterThanOrEqual(word(tl, 0).t1);
    const hi = word(tl, 0);
    const coffee = word(tl, 1);
    expect(coffee.t1 - coffee.t0).toBeGreaterThan(hi.t1 - hi.t0);
  });

  it('ajoute une pause après la ponctuation', () => {
    const calm = timeLine('Hi you');
    const pause = timeLine('Hi, you');
    expect(word(pause, 1).t0).toBeGreaterThan(word(calm, 1).t0);
  });

  it('ignore les espaces en trop et un texte vide', () => {
    expect(timeLine('  a   b ').words).toHaveLength(2);
    expect(timeLine('').words).toHaveLength(0);
  });
});

describe('mouthAt', () => {
  const tl = timeLine('Hello');
  it('ouvre la bouche pendant un mot et la ferme entre deux mots', () => {
    const w = word(tl, 0);
    expect(mouthAt(tl, (w.t0 + w.t1) / 2)[0]).toBeGreaterThan(0);
    expect(mouthAt(tl, w.t1 + 1)).toEqual([0, 0]);
  });

  it('arrondit la bouche sur « oo » et sur « u »', () => {
    const oo = timeLine('oo');
    expect(mouthAt(oo, 0.01)).toEqual([0.4, 1]);
    const u = timeLine('u');
    expect(mouthAt(u, 0.01)[1]).toBeGreaterThan(0.9);
  });

  it('traite « th » à part et un mot sans lettre comme un « a »', () => {
    expect(mouthAt(timeLine('th'), 0.01)).toEqual([0.2, 0]);
    expect(mouthAt(timeLine('123'), 0.01)[0]).toBe(0.9);
  });
});

describe('wordAt', () => {
  const tl = timeLine('one two three');
  it('suit le mot en cours', () => {
    expect(wordAt(tl, -1)).toBe(-1);
    expect(wordAt(tl, word(tl, 1).t0 + 0.01)).toBe(1);
    expect(wordAt(tl, tl.total)).toBe(2);
  });
});

describe('trackMouth', () => {
  it("lit la forme de l'image en cours, et le repos hors de la piste", () => {
    expect(trackMouth('_a', 0.01)).toEqual([0, 0]);
    expect(trackMouth('_a', 0.05)).toEqual([0.9, 0.12]);
    expect(trackMouth('_a', 3)).toEqual([0, 0]);
  });
});
