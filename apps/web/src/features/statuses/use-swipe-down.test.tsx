import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLOSE_DISTANCE, useSwipeDown } from './use-swipe-down';

const onClose = vi.fn();
const onClick = vi.fn();

function Probe() {
  const { dy, handlers } = useSwipeDown(onClose);
  return (
    <div data-testid="zone" data-dy={dy} {...handlers}>
      <button type="button" onClick={onClick}>
        suivant
      </button>
    </div>
  );
}
const zone = () => screen.getByTestId('zone');
const drag = (from: number, to: number) => {
  fireEvent.pointerDown(zone(), { clientY: from, pointerId: 1 });
  fireEvent.pointerMove(zone(), { clientY: to, pointerId: 1 });
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('useSwipeDown', () => {
  it('suit le doigt vers le bas', () => {
    render(<Probe />);
    drag(100, 160);
    expect(zone().dataset.dy).toBe('60');
  });

  it('ne bouge pas pour un simple toucher ni vers le haut', () => {
    render(<Probe />);
    drag(100, 104);
    expect(zone().dataset.dy).toBe('0');
    drag(100, 40);
    expect(zone().dataset.dy).toBe('0');
  });

  it('ferme quand on lâche après avoir assez glissé', () => {
    render(<Probe />);
    drag(100, 100 + CLOSE_DISTANCE + 20);
    fireEvent.pointerUp(zone(), { pointerId: 1 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('revient en place quand on lâche trop tôt', () => {
    render(<Probe />);
    drag(100, 160);
    fireEvent.pointerUp(zone(), { pointerId: 1 });
    expect(onClose).not.toHaveBeenCalled();
    expect(zone().dataset.dy).toBe('0');
  });

  it('annule le glissement si le système reprend le geste', () => {
    render(<Probe />);
    drag(100, 260);
    fireEvent.pointerCancel(zone(), { pointerId: 1 });
    expect(zone().dataset.dy).toBe('0');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignore les mouvements sans doigt posé', () => {
    render(<Probe />);
    fireEvent.pointerMove(zone(), { clientY: 300, pointerId: 1 });
    fireEvent.pointerUp(zone(), { pointerId: 1 });
    expect(zone().dataset.dy).toBe('0');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('laisse passer un toucher sur un bouton', () => {
    render(<Probe />);
    fireEvent.pointerDown(zone(), { clientY: 100, pointerId: 1 });
    fireEvent.pointerUp(zone(), { pointerId: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'suivant' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ne compte pas la fin d’un glissement comme un clic', () => {
    render(<Probe />);
    drag(100, 160);
    fireEvent.pointerUp(zone(), { pointerId: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'suivant' }));
    expect(onClick).not.toHaveBeenCalled();
    // Le clic suivant, lui, passe.
    fireEvent.click(screen.getByRole('button', { name: 'suivant' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
