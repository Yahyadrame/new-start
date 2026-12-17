import type { MissingWordQuestion } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MissingWordGame } from './missing-word-game';

const q = (id: number, answer: string): MissingWordQuestion => ({
  kind: 'MISSING_WORD',
  expressionId: id,
  sentence: 'I was ___ yesterday.',
  choices: [answer, 'b', 'c', 'd'],
  answer,
});

describe('MissingWordGame', () => {
  afterEach(cleanup);

  it('corrige, compte le score et envoie les ratées à la fin', () => {
    const onFinish = vi.fn();
    render(
      <MissingWordGame
        questions={[q(1, 'chilling'), q(2, 'stoked')]}
        onReplay={vi.fn()}
        onFinish={onFinish}
        xp={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'chilling' }));
    expect(screen.getByRole('status').textContent).toContain('Juste.');
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));
    fireEvent.click(screen.getByRole('button', { name: 'b' }));
    expect(screen.getByRole('status').textContent).toContain('Presque. stoked.');
    fireEvent.click(screen.getByRole('button', { name: 'Voir mon score' }));
    expect(onFinish).toHaveBeenCalledWith({ correct: 1, missedIds: [2] });
    expect(screen.getByText('1 bonnes réponses sur 2.')).toBeTruthy();
  });

  it("n'accepte qu'une réponse par question et montre l'XP", () => {
    const onReplay = vi.fn();
    render(
      <MissingWordGame questions={[q(1, 'a')]} onReplay={onReplay} onFinish={vi.fn()} xp={5} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'b' }));
    expect((screen.getByRole('button', { name: 'c' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Voir mon score' }));
    expect(screen.getByText('+5 XP')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    expect(onReplay).toHaveBeenCalled();
  });
});
