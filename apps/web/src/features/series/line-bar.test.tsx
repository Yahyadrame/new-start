import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LineBar } from './line-bar';

let tick = () => {};
vi.mock('../../shared/character/ticker', () => ({
  addTicker: (run: () => void) => {
    tick = run;
    return () => {};
  },
}));
afterEach(cleanup);

const setup = (progress: number, onJump = vi.fn()) =>
  render(
    <LineBar
      texts={['Hi', 'Good morning', 'Bye']}
      index={1}
      progress={() => progress}
      onJump={onJump}
    />,
  );

describe('LineBar', () => {
  it('saute à la réplique touchée et marque la réplique en cours', () => {
    const onJump = vi.fn();
    setup(-1, onJump);
    fireEvent.click(screen.getByRole('button', { name: 'Réplique 3' }));
    expect(onJump).toHaveBeenCalledWith(2);
    expect(screen.getByRole('button', { name: 'Réplique 2' }).getAttribute('aria-current')).toBe(
      'step',
    );
  });

  it('remplit le segment en cours au rythme de la voix, en entier à l’arrêt', () => {
    const fill = () =>
      screen.getByRole('button', { name: 'Réplique 2' }).querySelector('span span') as HTMLElement;
    setup(0.4);
    tick();
    expect(fill().style.transform).toBe('scaleX(0.4)');
    cleanup();
    setup(-1);
    tick();
    expect(fill().style.transform).toBe('scaleX(1)');
  });
});
