import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMuted, playPick, setMuted } from './sound';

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
});
