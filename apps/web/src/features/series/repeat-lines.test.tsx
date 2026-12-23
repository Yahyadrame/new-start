// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { LevelAnswerError } from '../../shared/speech/transcribe';
import { MAX_RECORDING_MS } from '../../shared/speech/use-recorder';
import { RepeatLines } from './repeat-lines';

const api = vi.hoisted(() => ({
  getVoiceConsent: vi.fn(),
  setVoiceConsent: vi.fn(),
  transcribeAnswer: vi.fn(),
}));
vi.mock('../../shared/voice-consent/voice-consent-api', () => api);
vi.mock('../../shared/speech/transcribe', async (orig) => ({
  ...(await orig<typeof import('../../shared/speech/transcribe')>()),
  transcribeAnswer: api.transcribeAnswer,
}));
vi.mock('../../shared/auth/session', () => ({
  ensureSession: vi.fn().mockResolvedValue({ accessToken: 'jeton' }),
}));

const t = fr.series.repeat;
const lines = [
  { speaker: 'jade' as const, en: "You're new here, right?", fr: "Tu es nouveau ici, c'est ça ?" },
  { speaker: 'toi' as const, en: "Yes, I'm [prénom].", fr: 'Oui, je suis [prénom].' },
];

const stopTrack = vi.fn();
const getUserMedia = vi.fn();
const stream = { getTracks: () => [{ stop: stopTrack }] };
class Recorder {
  state = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(readonly stream: unknown) {}
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['x']) });
    this.onstop?.();
  }
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const record = async () => {
  press(t.start);
  await screen.findByRole('button', { name: t.stop });
};
const say = async (heard: string) => {
  api.transcribeAnswer.mockResolvedValueOnce(heard);
  await record();
  press(t.stop);
};

beforeEach(() => {
  getUserMedia.mockResolvedValue(stream);
  api.getVoiceConsent.mockResolvedValue(true);
  vi.stubGlobal('MediaRecorder', Recorder);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const show = () => render(<RepeatLines lines={lines} name="Awa" />);

describe('RepeatLines', () => {
  it('montre la première réplique en anglais et en français', () => {
    show();
    expect(screen.getByText("You're new here, right?").getAttribute('lang')).toBe('en');
    expect(screen.getByText("Tu es nouveau ici, c'est ça ?")).toBeTruthy();
    expect(screen.getByRole('button', { name: t.model })).toBeTruthy();
  });

  it('« Écouter le modèle » allume le mot dit', async () => {
    vi.stubGlobal('speechSynthesis', {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: () => [],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        constructor(public text: string) {}
      },
    );
    show();
    press(t.model);
    await waitFor(() => expect(screen.getByText("You're").className).toContain('bg-accent'));
  });

  it('enregistre, envoie et marque le mot non reconnu', async () => {
    show();
    await say("you're new right");
    const mark = await screen.findByText(t.missedWord);
    expect(mark.parentElement?.textContent).toBe(`here, ${t.missedWord}`);
    expect(screen.getByText(t.someMissed)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.retry })).toBeTruthy();
  });

  it('tout reconnu : le dit', async () => {
    show();
    await say("You're new here right");
    expect(await screen.findByText(t.allRecognized)).toBeTruthy();
    expect(screen.queryByText(t.missedWord)).toBeNull();
  });

  it('sans accord, n’enregistre pas', async () => {
    api.getVoiceConsent.mockResolvedValue(false);
    show();
    press(t.start);
    fireEvent.click(await screen.findByRole('button', { name: t.consent.decline }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('micro refusé : message', async () => {
    getUserMedia.mockRejectedValue(new Error('NotAllowedError'));
    show();
    press(t.start);
    expect(await screen.findByText(t.denied)).toBeTruthy();
  });

  it('navigateur sans enregistrement : même message, sans demande d’accord', async () => {
    vi.stubGlobal('MediaRecorder', undefined);
    show();
    press(t.start);
    expect(await screen.findByText(t.denied)).toBeTruthy();
    expect(api.getVoiceConsent).not.toHaveBeenCalled();
  });

  it('transcription vide : message, aucun mot marqué', async () => {
    show();
    await say('');
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(screen.queryByText(t.missedWord)).toBeNull();
  });

  it('silence transcrit en ponctuation : rien entendu, aucun mot marqué', async () => {
    show();
    await say('...');
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(screen.queryByText(t.missedWord)).toBeNull();
  });

  it('le micro garde le focus pendant l’envoi', async () => {
    api.transcribeAnswer.mockReturnValueOnce(new Promise<string>(() => {}));
    show();
    await record();
    press(t.stop);
    await screen.findByText(t.sending);
    const mic = screen.getByRole<HTMLButtonElement>('button', { name: t.start });
    expect(mic.disabled).toBe(false);
    expect(mic.getAttribute('aria-disabled')).toBe('true');
  });

  it('arrêt automatique à 60 s : le dit', async () => {
    show();
    vi.useFakeTimers();
    await act(async () => press(t.start));
    act(() => void vi.advanceTimersByTime(MAX_RECORDING_MS));
    expect(screen.getByText(t.tooLong)).toBeTruthy();
    vi.useRealTimers();
  });

  it('écoute indisponible : message', async () => {
    show();
    api.transcribeAnswer.mockRejectedValueOnce(new LevelAnswerError(503, 'AI_UNAVAILABLE'));
    await record();
    press(t.stop);
    expect(await screen.findByText(t.unavailable)).toBeTruthy();
  });

  it('403 : redemande l’accord à l’appui suivant', async () => {
    show();
    api.transcribeAnswer.mockRejectedValueOnce(new LevelAnswerError(403, 'VOICE_CONSENT_REQUIRED'));
    await record();
    press(t.stop);
    await screen.findByText(t.unavailable);
    api.getVoiceConsent.mockResolvedValue(false);
    press(t.start);
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('double appui : un seul enregistrement', async () => {
    show();
    const button = screen.getByRole('button', { name: t.start });
    fireEvent.click(button);
    fireEvent.click(button);
    await screen.findByRole('button', { name: t.stop });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('changer de réplique coupe le micro', async () => {
    show();
    await record();
    press(fr.series.cards.next);
    expect(stopTrack).toHaveBeenCalled();
    expect(api.transcribeAnswer).not.toHaveBeenCalled();
    expect(screen.getByText("Yes, I'm Awa.")).toBeTruthy();
  });

  it('changer de réplique pendant l’envoi n’affiche pas l’ancien résultat', async () => {
    let answer: (text: string) => void = () => {};
    api.transcribeAnswer.mockReturnValueOnce(new Promise<string>((r) => (answer = r)));
    show();
    await record();
    press(t.stop);
    await screen.findByText(t.sending);
    press(fr.series.cards.next);
    await act(async () => answer('hello'));
    expect(screen.queryByText(t.someMissed)).toBeNull();
    expect(screen.queryByText(t.sending)).toBeNull();
  });
});
