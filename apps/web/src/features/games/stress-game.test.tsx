import type { StressQuestion } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { StressGame } from './stress-game';

const t = fr.games.stress;
const q = (id: number): StressQuestion => ({
  kind: 'STRESS',
  expressionId: id,
  word: 'comfortable',
  choices: ['com', 'fort', 'a', 'ble'],
  answer: 'fort',
});
const speak = vi.fn();
const cancel = vi.fn();
class Utterance {
  lang = '';
  rate = 1;
  constructor(public text: string) {}
}
const setup = (onFinish = vi.fn()) =>
  render(<StressGame questions={[q(1)]} onReplay={vi.fn()} onFinish={onFinish} xp={null} />);

describe('StressGame', () => {
  beforeEach(() => {
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    vi.stubGlobal('speechSynthesis', { speak, cancel });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    speak.mockClear();
    cancel.mockClear();
  });

  it('montre le mot et ses syllabes, et le dit en anglais', () => {
    setup();
    expect(screen.getByText('comfortable')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^(com|fort|a|ble)$/ })).toHaveLength(4);
    fireEvent.click(
      screen.getByRole('button', { name: t.listen.replace('{word}', 'comfortable') }),
    );
    expect(speak.mock.calls[0]?.[0]).toMatchObject({ text: 'comfortable', lang: 'en-US' });
  });

  it('corrige, montre l’accent en majuscules et n’envoie rien à la révision', () => {
    const onFinish = vi.fn();
    setup(onFinish);
    fireEvent.click(screen.getByRole('button', { name: 'com' }));
    expect(screen.getByRole('status').textContent).toContain('Presque. fort.');
    expect(screen.getByText('com · FORT · a · ble')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Voir mon score' }));
    expect(onFinish).toHaveBeenCalledWith({ correct: 0, missedIds: [] });
  });

  it('compte une bonne réponse', () => {
    const onFinish = vi.fn();
    setup(onFinish);
    fireEvent.click(screen.getByRole('button', { name: 'fort' }));
    fireEvent.click(screen.getByRole('button', { name: 'Voir mon score' }));
    expect(onFinish).toHaveBeenCalledWith({ correct: 1, missedIds: [] });
  });

  it('cache le bouton d’écoute sans voix et coupe la voix en quittant', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    setup();
    expect(screen.queryByRole('button', { name: /Écouter/ })).toBeNull();
    cleanup();
    vi.stubGlobal('speechSynthesis', { speak, cancel });
    setup().unmount();
    expect(cancel).toHaveBeenCalled();
  });
});
