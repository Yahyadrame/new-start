// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLinePlayer } from './use-line-player';

class Utterance {
  lang = '';
  rate = 1;
  pitch = 1;
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

let voices: { lang: string; voiceURI?: string }[] = [];
let spoken: Utterance[] = [];
const synth = Object.assign(new EventTarget(), {
  getVoices: () => voices,
  speak: vi.fn((u: Utterance) => spoken.push(u)),
  cancel: vi.fn(),
});
const texts = ['one', 'two', 'three'];
const last = () => spoken.at(-1) as Utterance;
const setup = () => renderHook(() => useLinePlayer(texts));
// Fin d'une réplique puis le silence qui la suit.
const finish = () => {
  act(() => last().onend?.());
  act(() => void vi.advanceTimersByTime(1000));
};
const cast = (speakers: Parameters<typeof useLinePlayer>[1]) => {
  const { result } = renderHook(() => useLinePlayer(texts, speakers));
  act(() => result.current.play());
  finish();
  return spoken;
};

beforeEach(() => {
  vi.useFakeTimers();
  voices = [];
  spoken = [];
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe('useLinePlayer', () => {
  it('Lecture enchaîne jusqu’à la dernière réplique puis `ended`', () => {
    const { result } = setup();
    act(() => result.current.play());
    expect(last()).toMatchObject({ text: 'one', lang: 'en-US', rate: 0.75 });
    finish();
    finish();
    expect(last().text).toBe('three');
    expect(result.current.ended).toBe(false);
    act(() => last().onend?.());
    expect(result.current).toMatchObject({ index: 2, playing: false, ended: true });
  });

  it('Pause arrête ; reprendre relit la même réplique', () => {
    const { result } = setup();
    act(() => result.current.next());
    expect(spoken).toHaveLength(0);
    act(() => result.current.play());
    act(() => result.current.pause());
    expect(result.current.playing).toBe(false);
    expect(synth.cancel).toHaveBeenCalled();
    act(() => result.current.play());
    expect(last().text).toBe('two');
  });

  it('le `onend` d’une réplique annulée n’avance pas', () => {
    const { result } = setup();
    act(() => result.current.play());
    const old = last();
    act(() => result.current.replay());
    act(() => old.onend?.());
    act(() => old.onerror?.());
    expect(result.current).toMatchObject({ index: 0, playing: true });
  });

  it('une erreur de la voix arrête la lecture sans avancer', () => {
    const { result } = setup();
    act(() => result.current.play());
    act(() => last().onerror?.());
    expect(result.current).toMatchObject({ index: 0, playing: false });
  });

  it('Précédente et Suivante restent dans les bornes', () => {
    const { result } = setup();
    act(() => result.current.previous());
    expect(result.current.index).toBe(0);
    act(() => result.current.next());
    act(() => result.current.next());
    expect(result.current).toMatchObject({ index: 2, ended: false });
    act(() => result.current.next());
    expect(result.current).toMatchObject({ index: 2, ended: true });
    act(() => result.current.previous());
    expect(result.current).toMatchObject({ index: 1, ended: false });
  });

  it('changer la vitesse relit la réplique en cours', () => {
    const { result } = setup();
    act(() => result.current.play());
    act(() => result.current.setRate(2));
    expect(last()).toMatchObject({ text: 'one', rate: 2 });
    expect(result.current.rate).toBe(2);
  });

  it('attend 1 s entre deux répliques', () => {
    const { result } = setup();
    act(() => result.current.play());
    act(() => last().onend?.());
    act(() => void vi.advanceTimersByTime(999));
    expect(spoken).toHaveLength(1);
    act(() => void vi.advanceTimersByTime(1));
    expect(last().text).toBe('two');
  });

  it.each(['pause', 'démontage'])('%s pendant le silence : rien ne repart', (how) => {
    const { result, unmount } = setup();
    act(() => result.current.play());
    act(() => last().onend?.());
    act(() => (how === 'pause' ? result.current.pause() : unmount()));
    act(() => void vi.advanceTimersByTime(1000));
    expect(spoken).toHaveLength(1);
  });

  it('deux voix anglaises : une par personnage, jamais la française', () => {
    voices = [
      { lang: 'fr-FR', voiceURI: 'a' },
      { lang: 'en-US', voiceURI: 'c' },
      { lang: 'en-GB', voiceURI: 'b' },
    ];
    const [jade, toi] = cast(['jade', 'toi']);
    expect(jade?.voice).not.toBe(toi?.voice);
    expect([jade?.voice, toi?.voice]).not.toContain(voices[0]);
  });

  it('une seule voix : la hauteur distingue les personnages', () => {
    voices = [{ lang: 'en-US', voiceURI: 'a' }];
    const [jade, toi] = cast(['jade', 'toi']);
    expect(jade?.pitch).not.toBe(toi?.pitch);
  });

  it('sans personnages : hauteur normale', () => {
    const { result } = setup();
    act(() => result.current.play());
    expect(last().pitch).toBe(1);
  });

  it('liste de voix vide : disponible ; que du français : non ; `voiceschanged` met à jour', () => {
    const { result } = setup();
    expect(result.current.voiceAvailable).toBe(true);
    voices = [{ lang: 'fr-FR' }];
    act(() => void synth.dispatchEvent(new Event('voiceschanged')));
    expect(result.current.voiceAvailable).toBe(false);
    voices = [{ lang: 'en-GB' }];
    act(() => void synth.dispatchEvent(new Event('voiceschanged')));
    expect(result.current.voiceAvailable).toBe(true);
  });

  it('sans synthèse vocale : indisponible, Suivante marche', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    const { result } = setup();
    expect(result.current.voiceAvailable).toBe(false);
    act(() => result.current.play());
    act(() => result.current.next());
    expect(result.current).toMatchObject({ index: 1, playing: false });
  });

  it('le démontage appelle `cancel`', () => {
    const { result, unmount } = setup();
    act(() => result.current.play());
    synth.cancel.mockClear();
    unmount();
    expect(synth.cancel).toHaveBeenCalled();
  });
});
