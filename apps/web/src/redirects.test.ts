import { describe, expect, it } from 'vitest';
import { redirects } from '../redirects.mjs';

describe('redirects', () => {
  it('renvoie les anciens onglets vers « Jouer », chacun sur le sien', () => {
    expect(redirects()).toEqual([
      { source: '/games', destination: '/play', permanent: false },
      { source: '/series', destination: '/play?tab=series', permanent: false },
    ]);
  });
});
