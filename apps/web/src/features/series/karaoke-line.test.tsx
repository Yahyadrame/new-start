import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { activeWord, KaraokeLine } from './karaoke-line';

const reduced = vi.fn(() => false);
vi.mock('../../shared/motion/motion', () => ({ useReducedMotion: () => reduced() }));
let tick: (t: number, dt: number) => void = () => {};
const stop = vi.fn();
vi.mock('../../shared/character/ticker', () => ({
  addTicker: (fn: (t: number, dt: number) => void) => {
    tick = fn;
    return stop;
  },
}));

describe('activeWord', () => {
  it("suit l'avancée dans la réplique", () => {
    expect(activeWord('one two three', 0)).toBe(0);
    expect(activeWord('one two three', 1)).toBe(2);
  });
  it('suit les heures relevées sur la voix quand elles existent', () => {
    const starts = [100, 700, 800];
    expect(activeWord('one two three', 0.05, starts)).toBe(-1);
    expect(activeWord('one two three', 0.5, starts)).toBe(0);
    expect(activeWord('one two three', 0.75, starts)).toBe(1);
  });
  it('allume rien quand la voix ne parle pas', () => {
    expect(activeWord('one two', -1)).toBe(-1);
    expect(activeWord('one two', 1.5)).toBe(-1);
  });
});

describe('KaraokeLine', () => {
  afterEach(() => {
    vi.clearAllMocks();
    reduced.mockReturnValue(false);
  });

  it('affiche un texte simple tant que la voix est muette', () => {
    render(<KaraokeLine text="Can I get a coffee?" progress={() => -1} />);
    expect(screen.getByText('Can I get a coffee?').getAttribute('lang')).toBe('en');
  });

  it('allume le mot dit pendant la lecture', () => {
    let at = 0;
    render(<KaraokeLine text="Can I get a coffee?" progress={() => at} />);
    act(() => tick(1, 0.016));
    expect(screen.getByText('Can').className).toContain('bg-accent');
    expect(screen.getByText('coffee?').className).not.toContain('bg-accent');
    at = 1;
    act(() => tick(2, 0.016));
    expect(screen.getByText('coffee?').className).toContain('bg-accent');
    expect(screen.getByText('Can').className).not.toContain('bg-accent');
  });

  it('garde les espaces entre les mots, pour que les longues phrases passent à la ligne', () => {
    const { container } = render(<KaraokeLine text="Can I get a coffee?" progress={() => 0} />);
    act(() => tick(1, 0.016));
    expect(container.textContent).toBe('Can I get a coffee?');
  });

  it("revient au texte simple quand la voix s'arrête, et coupe sa boucle en partant", () => {
    let at = 0.5;
    const { unmount } = render(<KaraokeLine text="one two three" progress={() => at} />);
    act(() => tick(1, 0.016));
    expect(screen.queryByText('one two three')).toBeNull();
    at = -1;
    act(() => tick(2, 0.016));
    expect(screen.getByText('one two three')).toBeTruthy();
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it("n'allume rien quand l'appareil demande moins de mouvement", () => {
    reduced.mockReturnValue(true);
    render(<KaraokeLine text="one two" progress={() => 0.5} />);
    expect(screen.getByText('one two')).toBeTruthy();
  });
});
