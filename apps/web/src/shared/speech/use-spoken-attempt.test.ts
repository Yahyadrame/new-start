import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LevelAnswerError } from './transcribe';
import { useSpokenAttempt } from './use-spoken-attempt';

const mocks = vi.hoisted(() => ({
  transcribe: vi.fn(),
  forget: vi.fn(),
  recorder: { recording: false, timedOut: false, start: vi.fn(), stop: vi.fn() },
}));

vi.mock('../auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
vi.mock('../voice-consent/use-voice-consent', () => ({
  useVoiceConsent: () => ({ ensure: () => Promise.resolve(true), forget: mocks.forget }),
}));
vi.mock('./transcribe', async (original) => ({
  ...(await original<typeof import('./transcribe')>()),
  transcribeAnswer: mocks.transcribe,
}));
vi.mock('./use-recorder', () => ({
  canRecord: () => true,
  useRecorder: () => mocks.recorder,
}));

const texts = {
  consent: { title: 't', body: 'b', accept: 'a', decline: 'd' },
  denied: 'refusé',
  unavailable: 'indisponible',
  empty: 'rien',
};
const onStart = vi.fn();
const setup = () => renderHook(() => useSpokenAttempt({ expected: 'Hello Tom', texts, onStart }));

async function say(hook: ReturnType<typeof setup>) {
  mocks.recorder.recording = true;
  hook.rerender();
  await act(() => hook.result.current.onMic());
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.recorder.recording = false;
  mocks.recorder.start.mockResolvedValue(true);
  mocks.recorder.stop.mockResolvedValue(new Blob(['x']));
});

describe('useSpokenAttempt', () => {
  it('coupe le son avant d’ouvrir le micro, et signale un micro refusé', async () => {
    mocks.recorder.start.mockResolvedValue(false);
    const hook = setup();
    await act(() => hook.result.current.onMic());
    expect(onStart).toHaveBeenCalled();
    expect(hook.result.current.error).toBe('refusé');
  });

  it('rend les mots reconnus', async () => {
    mocks.transcribe.mockResolvedValue('hello');
    const hook = setup();
    await say(hook);
    expect(hook.result.current.words?.map((w) => w.recognized)).toEqual([true, false]);
  });

  it('traite « ... » comme un silence', async () => {
    mocks.transcribe.mockResolvedValue('...');
    const hook = setup();
    await say(hook);
    expect(hook.result.current.error).toBe('rien');
    expect(hook.result.current.words).toBeNull();
  });

  it('oublie le consentement sur un 403', async () => {
    mocks.transcribe.mockRejectedValue(new LevelAnswerError(403));
    const hook = setup();
    await say(hook);
    expect(mocks.forget).toHaveBeenCalled();
    expect(hook.result.current.error).toBe('indisponible');
  });
});
