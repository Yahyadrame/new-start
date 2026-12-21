import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasEnglishVoice,
  isMuted,
  playPick,
  playVerdict,
  setMuted,
  speak as say,
  speechVoice,
  stopSpeaking,
} from './sound';

const speak = vi.fn();
const start = vi.fn();
const node = () => ({
  connect: (next: unknown) => next,
  start,
  stop: vi.fn(),
  frequency: { value: 0 },
  gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
});
function stubAudio() {
  vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn() });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = '';
      constructor(public text: string) {}
    },
  );
  vi.stubGlobal(
    'AudioContext',
    class {
      currentTime = 0;
      destination = {};
      createOscillator = node;
      createGain = node;
    },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
});

describe('sound', () => {
  it('joue deux notes et lit le mot en anglais', () => {
    stubAudio();
    playPick('Travel');
    expect(start).toHaveBeenCalledTimes(2);
    expect(speak.mock.calls[0]?.[0]).toMatchObject({ text: 'Travel', lang: 'en-US' });
  });
  it('se tait une fois le son coupé, et garde ce choix', () => {
    stubAudio();
    setMuted(true);
    playPick('Travel');
    expect(isMuted()).toBe(true);
    expect(speak).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
  });
  it('ne casse rien sur un appareil sans audio', () => {
    expect(() => playPick('Travel')).not.toThrow();
  });
  it('lit à la demande même son coupé, mais tait le verdict', () => {
    stubAudio();
    setMuted(true);
    say('Turn left.');
    playVerdict(true);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });
  it('joue un verdict différent selon la réponse', () => {
    stubAudio();
    playVerdict(true);
    playVerdict(false);
    expect(start).toHaveBeenCalledTimes(5);
  });
  it('applique la vitesse, la voix et les rappels demandés', () => {
    stubAudio();
    const onEnd = vi.fn();
    const onError = vi.fn();
    const british = { lang: 'en-GB' } as SpeechSynthesisVoice;
    say('Hi', { rate: 0.6, voice: british, onEnd, onError });
    const said = speak.mock.calls[0]?.[0];
    expect(said).toMatchObject({ rate: 0.6, voice: british, lang: 'en-GB' });
    said.onend();
    said.onerror();
    expect(onEnd).toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });
  it("sait si l'appareil peut parler anglais", () => {
    expect(speechVoice()).toBeUndefined();
    expect(hasEnglishVoice()).toBe(false);
    expect(() => stopSpeaking()).not.toThrow();
    const voices: { lang: string }[] = [];
    vi.stubGlobal('speechSynthesis', { getVoices: () => voices });
    expect(hasEnglishVoice()).toBe(true); // liste pas encore chargée
    voices.push({ lang: 'fr-FR' });
    expect(hasEnglishVoice()).toBe(false);
    voices.push({ lang: 'en-US' });
    expect(hasEnglishVoice()).toBe(true);
  });
});
