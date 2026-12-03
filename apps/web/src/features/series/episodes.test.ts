import { describe, expect, it } from 'vitest';
import { EPISODES, findEpisode } from './episodes';

describe('épisodes de la semaine 1', () => {
  it('charge les 7 épisodes dans l’ordre', () => {
    expect(EPISODES.map((e) => e.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `s1e0${n}`));
  });

  it('retrouve un épisode par son identifiant, rien sinon', () => {
    expect(findEpisode('s1e03')).toBe(EPISODES[2]);
    expect(findEpisode('s9e99')).toBeUndefined();
  });
});
