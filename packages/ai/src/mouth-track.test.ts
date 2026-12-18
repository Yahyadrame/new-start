import { describe, expect, it } from 'vitest';
import { mouthTrack } from './mouth-track.js';

const said: Record<string, string> = { my: 'M AY1', pop: 'P AA1 P' };

describe('mouthTrack', () => {
  it("écrit une forme de bouche par image de 40 ms, d'après les sons du mot", () => {
    // « my » : m (1 part), a puis i (1 part chacun), sur 0,12 s.
    expect(mouthTrack('My', [[0, 0.12]], said)).toBe('mai');
  });

  it('ferme la bouche entre les mots et ne garde rien après le dernier', () => {
    expect(
      mouthTrack(
        'pop, pop!',
        [
          [0.04, 0.2],
          [0.28, 0.44],
        ],
        said,
      ),
    ).toBe('_maam__maam');
  });

  it('prend les lettres quand le mot manque au dictionnaire', () => {
    expect(mouthTrack('Bo', [[0, 0.08]], said)).toBe('bo');
  });
});
