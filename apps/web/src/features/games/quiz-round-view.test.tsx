import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizRoundView } from './quiz-round-view';

const question = {
  kind: 'MISSING_WORD' as const,
  expressionId: 1,
  sentence: 'a ___',
  answer: 'yes',
  choices: ['yes', 'no'],
};
const base = {
  index: 0,
  total: 2,
  hint: 'Indice',
  prompt: <p>Consigne</p>,
  question,
  picked: null,
  answered: false,
  onChoose: vi.fn(),
  onNext: vi.fn(),
};

describe('QuizRoundView', () => {
  it('affiche la consigne et transmet le choix', () => {
    render(<QuizRoundView {...base} />);
    expect(screen.getByText('Consigne')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'no' }));
    expect(base.onChoose).toHaveBeenCalledWith('no');
  });

  it('montre la correction, l’ajout et la suite une fois répondu', () => {
    render(<QuizRoundView {...base} answered picked="yes" reveal={<p>Phrase</p>} index={1} />);
    expect(screen.getByText('Phrase')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /voir mon score/i }));
    expect(base.onNext).toHaveBeenCalled();
  });
});
