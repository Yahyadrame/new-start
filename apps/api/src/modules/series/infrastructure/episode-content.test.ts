import { describe, expect, it } from 'vitest';
import { loadEpisodes } from './episode-content.js';

describe('loadEpisodes', () => {
  it('lit et valide les 7 épisodes', () => {
    const episodes = loadEpisodes();
    expect([...episodes.keys()]).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `s1e0${n}`));
    expect(episodes.get('s1e01')?.roleplay.aiRoles).toEqual(['jade']);
  });
});
