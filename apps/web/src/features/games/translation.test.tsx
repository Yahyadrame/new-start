import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChoicesTranslation } from './translation';

const question = {
  kind: 'MISSING_WORD' as const,
  expressionId: 1,
  sentence: 'I ___ it.',
  choices: ['a', 'b', 'c', 'd'],
  answer: 'a',
};

describe('ChoicesTranslation', () => {
  afterEach(cleanup);

  it('donne le français de chaque proposition', () => {
    render(
      <ChoicesTranslation
        question={{ ...question, choicesFr: ['un', 'deux', 'trois', 'quatre'] }}
      />,
    );
    expect(screen.getByText('trois')).toBeTruthy();
  });

  it('donne le français de la phrase complète', () => {
    render(<ChoicesTranslation question={{ ...question, sentenceFr: 'Je le sais.' }} />);
    expect(screen.getByText('I a it.')).toBeTruthy();
    expect(screen.getByText('Je le sais.')).toBeTruthy();
  });

  it('ne montre rien pour une partie gardée hors connexion avant les traductions', () => {
    const { container } = render(<ChoicesTranslation question={question} />);
    expect(container.innerHTML).toBe('');
  });
});
