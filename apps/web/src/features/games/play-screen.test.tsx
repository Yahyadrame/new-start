import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('./games-tab', () => ({ GamesTab: () => <p>contenu des jeux</p> }));
vi.mock('../../shared/navigation', () => ({
  BottomNav: () => <nav>barre du bas</nav>,
  NotificationsBell: () => <span>cloche</span>,
}));
const { PlayScreen } = await import('./play-screen');

const t = fr.play;
const open = (name: string) =>
  fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 });

afterEach(cleanup);

describe('PlayScreen', () => {
  it('met la cloche des notifications dans l’en-tête, à côté du titre', () => {
    render(<PlayScreen />);
    const heading = screen.getByRole('heading', { level: 1, name: t.title });
    expect(heading.parentElement?.tagName).toBe('HEADER');
    expect(heading.parentElement?.textContent).toContain('cloche');
  });

  it('propose « Jeux » puis « Série », avec la barre du bas', () => {
    render(<PlayScreen />);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([t.games, t.series]);
    expect(screen.getByRole('tabpanel').textContent).toBe('contenu des jeux');
    expect(screen.getByText('barre du bas')).toBeTruthy();
  });

  it('annonce la série comme « Bientôt »', () => {
    render(<PlayScreen />);
    open(t.series);
    const panel = screen.getByRole('tabpanel', { name: t.series });
    expect(panel.textContent).toContain(fr.comingSoon.badge);
    expect(panel.textContent).toContain(t.seriesSoon);
  });

  it('garde les jeux en place, masqués, pendant un passage par la série', () => {
    render(<PlayScreen />);
    const games = screen.getByText('contenu des jeux');
    open(t.series);
    expect(games.isConnected).toBe(true);
    expect(games.parentElement?.getAttribute('data-state')).toBe('inactive');
    expect(games.parentElement?.className).toContain('data-[state=inactive]:hidden');
  });
});
