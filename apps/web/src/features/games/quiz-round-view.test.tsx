import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizRoundView } from './quiz-round-view';

vi.mock('../../shared/sound/sound', () => ({ playVerdict: vi.fn() }));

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

  it('annonce la série et fait rebondir la bonne réponse', () => {
    const { container } = render(<QuizRoundView {...base} answered picked="yes" streak={3} />);
    const view = within(container);
    expect(view.getByText('3 in a row!')).toBeTruthy();
    expect(view.getByRole('button', { name: 'yes' }).hasAttribute('data-reveal')).toBe(true);
  });

  it('reste doux quand c’est raté', () => {
    render(<QuizRoundView {...base} answered picked="no" />);
    expect(screen.getByText('Almost!')).toBeTruthy();
  });
});
