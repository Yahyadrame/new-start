import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { YourTurn } from './your-turn';

const attempt = vi.hoisted(() => ({
  current: {} as Record<string, unknown>,
}));
vi.mock('../../shared/speech/use-spoken-attempt', () => ({
  useSpokenAttempt: () => attempt.current,
}));
afterEach(cleanup);

const setup = (words: { word: string; recognized: boolean }[] | null) => {
  attempt.current = { words, recording: false, busy: false, onMic: vi.fn() };
  const onReaction = vi.fn();
  const onDone = vi.fn();
  render(
    <YourTurn text="Hello Sam" name="Awa" full={false} onReaction={onReaction} onDone={onDone} />,
  );
  return { onReaction, onDone };
};
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('YourTurn', () => {
  it('montre la phrase, ouvre le micro et laisse passer', () => {
    const { onReaction, onDone } = setup(null);
    expect(screen.getByText('Hello Sam')).toBeTruthy();
    click(fr.series.repeat.start);
    expect(attempt.current.onMic).toHaveBeenCalled();
    click(fr.series.turn.skip);
    expect(onDone).toHaveBeenCalled();
    expect(onReaction).toHaveBeenLastCalledWith(undefined);
  });

  it('fait réagir le personnage selon les mots reconnus', () => {
    const good = setup([{ word: 'Hello', recognized: true }]);
    expect(good.onReaction).toHaveBeenLastCalledWith('cheer');
    expect(screen.getByRole('button', { name: fr.series.turn.next })).toBeTruthy();
    cleanup();
    const bad = setup([{ word: 'Hello', recognized: false }]);
    expect(bad.onReaction).toHaveBeenLastCalledWith('laugh');
    expect(screen.getByText(fr.series.turn.almost)).toBeTruthy();
  });
});
