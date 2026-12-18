import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameEnd, reviewedFrom } from './game-end';

describe('GameEnd', () => {
  afterEach(cleanup);

  it('montre le score, l’XP et rejoue au clic', () => {
    const onReplay = vi.fn();
    render(<GameEnd score={3} total={5} xp={15} onReplay={onReplay} />);
    expect(screen.getByText('3 bonnes réponses sur 5.')).toBeTruthy();
    expect(screen.getByText('+15 XP')).toBeTruthy();
    expect(screen.getByText('60 %')).toBeTruthy();
    expect(screen.queryByText('Temps')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    expect(onReplay).toHaveBeenCalled();
  });

  it('cache l’XP tant qu’il est inconnu et accepte un autre libellé', () => {
    render(<GameEnd score={0} total={2} xp={null} onReplay={vi.fn()} replayLabel="Retour" />);
    expect(screen.queryByText(/XP/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Retour' })).toBeTruthy();
  });

  it('affiche la durée de la partie', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100_000);
    render(<GameEnd score={1} total={1} xp={null} onReplay={vi.fn()} startedAt={35_000} />);
    expect(screen.getByText('1:05')).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('fait réagir Kiki selon la réussite', () => {
    const { rerender, container } = render(
      <GameEnd score={3} total={5} xp={null} onReplay={vi.fn()} />,
    );
    expect(screen.getByText('Great job!')).toBeTruthy();
    expect(container.querySelector('[data-head]')).toBeTruthy();
    rerender(<GameEnd score={1} total={5} xp={null} onReplay={vi.fn()} />);
    expect(screen.getByText('Good try!')).toBeTruthy();
  });

  it('liste ce qui a été revu, réussi ou à revoir', () => {
    const reviewed = reviewedFrom(
      [
        [1, 'Calm down'],
        [2, 'Hurry up'],
      ],
      [2],
    );
    render(<GameEnd score={1} total={2} xp={null} onReplay={vi.fn()} reviewed={reviewed} />);
    const rows = screen.getAllByRole('listitem').map((row) => row.textContent);
    expect(rows).toEqual(['Calm downréussi', 'Hurry upà revoir']);
  });
});
