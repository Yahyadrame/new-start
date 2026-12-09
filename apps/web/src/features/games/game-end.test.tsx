import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameEnd } from './game-end';

describe('GameEnd', () => {
  afterEach(cleanup);

  it('montre le score, l’XP et rejoue au clic', () => {
    const onReplay = vi.fn();
    render(<GameEnd score={3} total={5} xp={15} onReplay={onReplay} />);
    expect(screen.getByText('3 bonnes réponses sur 5.')).toBeTruthy();
    expect(screen.getByText('+15 XP')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    expect(onReplay).toHaveBeenCalled();
  });

  it('cache l’XP tant qu’il est inconnu et accepte un autre libellé', () => {
    render(<GameEnd score={0} total={2} xp={null} onReplay={vi.fn()} replayLabel="Retour" />);
    expect(screen.queryByText(/XP/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Retour' })).toBeTruthy();
  });
});
