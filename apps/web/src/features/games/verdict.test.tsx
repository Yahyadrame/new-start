import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { reactionFor, Verdict } from './verdict';

const playVerdict = vi.fn();
vi.mock('../../shared/sound/sound', () => ({ playVerdict: (c: boolean) => playVerdict(c) }));

describe('reactionFor', () => {
  it('encourage une bonne réponse, puis annonce la série à partir de 3', () => {
    expect(reactionFor(true, 1)).toBe('Nice!');
    expect(reactionFor(true, 2)).toBe('Nice!');
    expect(reactionFor(true, 3)).toBe('3 in a row!');
  });

  it('reste doux après une mauvaise réponse', () => {
    expect(reactionFor(false, 0)).toBe('Almost!');
  });
});

describe('Verdict', () => {
  it('affiche le texte et le mot de Kiki, et joue le son une fois', () => {
    render(
      <Verdict correct streak={3}>
        Juste.
      </Verdict>,
    );
    expect(screen.getByText('Juste.')).toBeTruthy();
    expect(screen.getByText('3 in a row!').getAttribute('lang')).toBe('en');
    expect(playVerdict).toHaveBeenCalledWith(true);
  });

  it('secoue doucement quand c’est raté', () => {
    const { container } = render(
      <Verdict correct={false} streak={0}>
        Presque.
      </Verdict>,
    );
    expect(container.firstElementChild?.className).toBe('verdict-shake');
    expect(playVerdict).toHaveBeenCalledWith(false);
  });
});
