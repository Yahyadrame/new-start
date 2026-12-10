import type { MissingWordQuestion } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { compareWords } from '../../shared/speech/compare-words';
import { isUnderstood, SayItGame } from './say-it-game';

const t = fr.games.sayIt;
const mocks = vi.hoisted(() => ({
  attempt: {
    recording: false,
    timedOut: false,
    busy: false,
    sending: false,
    words: null as { word: string; recognized: boolean }[] | null,
    tries: 0,
    error: '',
    onMic: vi.fn(),
    consentDialog: null,
  },
}));
vi.mock('../../shared/speech/use-spoken-attempt', () => ({
  useSpokenAttempt: () => mocks.attempt,
}));

const question: MissingWordQuestion = {
  kind: 'MISSING_WORD',
  expressionId: 7,
  sentence: 'I will ___ tonight.',
  sentenceFr: 'Je vais me détendre ce soir.',
  choices: ['chill out', 'show up', 'give up', 'hang on'],
  choicesFr: ['se détendre', 'arriver', 'abandonner', 'patienter'],
  answer: 'chill out',
};
const heard = (text: string) => compareWords('I will chill out tonight.', text);
const finish = vi.fn();
const setup = () =>
  render(<SayItGame questions={[question]} onReplay={vi.fn()} onFinish={finish} xp={null} />);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(mocks.attempt, { words: null, tries: 0, error: '' });
});
afterEach(cleanup);

describe('isUnderstood', () => {
  it('ne juge que les mots de l’expression', () => {
    expect(isUnderstood(question, heard('we chill out'))).toBe(true);
    expect(isUnderstood(question, heard('I will chill tonight'))).toBe(false);
  });
});

describe('SayItGame', () => {
  it('compte une phrase comprise et montre le français après', () => {
    mocks.attempt.words = heard('I will chill out tonight');
    mocks.attempt.tries = 1;
    setup();
    expect(screen.getByText(t.understood)).toBeTruthy();
    expect(screen.getByText('se détendre')).toBeTruthy();
    expect(screen.queryByRole('button', { name: fr.series.repeat.retry })).toBeNull();
    press(t.last);
    expect(finish).toHaveBeenCalledWith({ correct: 1, missedIds: [] });
  });

  it('retire le micro après deux essais ratés et garde la phrase à réviser', () => {
    mocks.attempt.words = heard('hello');
    mocks.attempt.tries = 2;
    setup();
    expect(screen.queryByRole('button', { name: fr.series.repeat.retry })).toBeNull();
    press(t.last);
    expect(finish).toHaveBeenCalledWith({ correct: 0, missedIds: [7] });
  });

  it('passer compte comme non comprise', () => {
    setup();
    press(t.skip);
    expect(finish).toHaveBeenCalledWith({ correct: 0, missedIds: [7] });
  });

  it('ne crée pas de carte quand le micro ou le réseau a manqué', () => {
    mocks.attempt.error = t.unavailable;
    setup();
    press(t.skip);
    expect(finish).toHaveBeenCalledWith({ correct: 0, missedIds: [] });
  });
});
