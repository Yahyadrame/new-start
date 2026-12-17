import type { MissingWordQuestion } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { ListenGame } from './listen-game';

const t = fr.games.listen;
const q = (id: number, answer: string): MissingWordQuestion => ({
  kind: 'MISSING_WORD',
  expressionId: id,
  sentence: 'I was ___ yesterday.',
  choices: [answer, 'b', 'c', 'd'],
  answer,
});
const speak = vi.fn();
const cancel = vi.fn();
class Utterance {
  lang = '';
  rate = 1;
  constructor(public text: string) {}
}

describe('ListenGame', () => {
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

  it('dit la phrase entière en anglais, normalement puis lentement', () => {
    render(
      <ListenGame questions={[q(1, 'chilling')]} onReplay={vi.fn()} onFinish={vi.fn()} xp={null} />,
    );
    fireEvent.click(screen.getByRole('button', { name: t.play }));
    fireEvent.click(screen.getByRole('button', { name: t.slow }));
    const [first, second] = speak.mock.calls.map(([u]) => u as Utterance);
    expect(first).toMatchObject({ text: 'I was chilling yesterday.', lang: 'en-US', rate: 0.9 });
    expect(second?.rate).toBe(0.6);
  });

  it('corrige, montre la phrase après la réponse et envoie le score', () => {
    const onFinish = vi.fn();
    render(
      <ListenGame
        questions={[q(1, 'chilling')]}
        onReplay={vi.fn()}
        onFinish={onFinish}
        xp={null}
      />,
    );
    expect(screen.queryByText('I was chilling yesterday.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'b' }));
    expect(screen.getByRole('status').textContent).toContain('Presque. chilling.');
    expect(screen.getByText('I was chilling yesterday.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Voir mon score' }));
    expect(onFinish).toHaveBeenCalledWith({ correct: 0, missedIds: [1] });
  });

  it('coupe la voix en quittant le jeu', () => {
    render(
      <ListenGame questions={[q(1, 'a')]} onReplay={vi.fn()} onFinish={vi.fn()} xp={null} />,
    ).unmount();
    expect(cancel).toHaveBeenCalled();
  });

  it('prévient quand le navigateur ne sait pas parler', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    render(<ListenGame questions={[q(1, 'a')]} onReplay={vi.fn()} onFinish={vi.fn()} xp={null} />);
    expect(screen.getByRole('alert').textContent).toBe(t.unsupported);
  });
});
