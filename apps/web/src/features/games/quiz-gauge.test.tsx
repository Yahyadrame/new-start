import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuizGauge } from './quiz-gauge';

describe('QuizGauge', () => {
  it('dessine un segment par question, marqué selon la réponse', () => {
    const { container } = render(<QuizGauge total={4} results={[true, false]} streak={0} />);
    const marks = [...container.querySelectorAll('[data-result]')].map((s) =>
      s.getAttribute('data-result'),
    );
    expect(marks).toEqual(['ok', 'ko', 'todo', 'todo']);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('1 bonne réponse sur 4');
  });

  it("montre la série à partir de 2 bonnes réponses d'affilée seulement", () => {
    const { rerender } = render(<QuizGauge total={4} results={[true]} streak={1} />);
    expect(screen.queryByText('1 de suite')).toBeNull();
    rerender(<QuizGauge total={4} results={[true, true]} streak={2} />);
    expect(screen.getByText('2 de suite')).toBeTruthy();
  });
});
