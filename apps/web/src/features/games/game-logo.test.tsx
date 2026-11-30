import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GameLogo, type GameLogoName } from './game-logo';

const games: GameLogoName[] = ['true-false', 'match', 'time-attack', 'line', 'dictation'];
const logo = (game: GameLogoName, className = 'size-16') =>
  render(<GameLogo game={game} className={className} />).container.querySelector(
    'svg',
  ) as SVGSVGElement;

afterEach(cleanup);

describe('GameLogo', () => {
  it('donne à chaque jeu son propre dessin', () => {
    const drawings = games.map((game) => logo(game).innerHTML);
    expect(new Set(drawings).size).toBe(games.length);
  });

  it.each(games)('pose le dessin de « %s » sur le fond de logo du thème', (game) => {
    const [background, ...shapes] = Array.from(logo(game).children);
    expect(background?.getAttribute('class')).toBe('fill-logo-bg');
    expect(shapes.length).toBeGreaterThan(0);
  });

  it('reste décoratif : le nom du jeu est écrit à côté', () => {
    expect(logo('match').getAttribute('aria-hidden')).toBe('true');
  });

  it('prend la taille demandée', () => {
    expect(logo('match', 'size-10').getAttribute('class')).toContain('size-10');
  });
});
