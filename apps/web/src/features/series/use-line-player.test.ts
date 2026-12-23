// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLinePlayer } from './use-line-player';

vi.mock('./name-lines', () => ({
  nameRecording: (text: string) => (text === "I'm Awa." ? 'blob:awa' : undefined),
}));

vi.mock('./audio-manifest.json', () => ({
  default: { 'clip one': '/audio/one.mp3', 'clip two': '/audio/two.mp3' },
}));

// « clip one » a sa piste (bouche ouverte d'entrée), « clip two » non.
vi.mock('./audio-mouths.json', () => ({ default: { 'clip one': 'aaaa' } }));

class Utterance {
  lang = '';
  rate = 1;
  pitch = 1;
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

let voices: { lang: string; name?: string }[] = [];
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

  it('deux voix : la voix par défaut, puis la britannique connue, hauteur intacte', () => {
    voices = [
      { lang: 'en-GB', name: 'Grandma' },
      { lang: 'en-US', name: 'Samantha' },
      { lang: 'en-GB', name: 'Daniel' },
    ];
    const [jade, toi] = cast(['jade', 'toi']);
    expect(jade).toMatchObject({ voice: null, lang: 'en-US', pitch: 1 });
    expect(toi).toMatchObject({ voice: voices[2], lang: 'en-GB', pitch: 1 });
  });

  it('une seule voix britannique, nom traduit (Android) : elle sert de seconde voix', () => {
    voices = [{ lang: 'en_GB', name: 'anglais Royaume-Uni' }];
    expect(cast(['jade', 'toi'])[1]?.voice).toBe(voices[0]);
  });

  it('plusieurs britanniques inconnues : on garde la voix par défaut', () => {
    voices = [
      { lang: 'en-GB', name: 'Grandma' },
      { lang: 'en-GB', name: 'Rocko' },
    ];
    expect(cast(['jade', 'toi'])[1]).toMatchObject({ voice: null, lang: 'en-US' });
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

describe('useLinePlayer avec des fichiers préparés', () => {
  class Clip {
    static all: Clip[] = [];
    src = '';
    playbackRate = 1;
    defaultPlaybackRate = 1;
    muted = false;
    ended = false;
    onpause: (() => void) | null = null;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    play = vi.fn(() => Promise.resolve());
    pause = vi.fn();
    constructor() {
      Clip.all.push(this);
    }
  }
  const audio = () => Clip.all[0] as Clip;
  const recorded = ['clip one', 'clip two', 'phone only'];
  const start = () => {
    const hook = renderHook(() => useLinePlayer(recorded));
    act(() => hook.result.current.play());
    return hook;
  };

  beforeEach(() => {
    Clip.all = [];
    vi.stubGlobal('Audio', Clip);
  });

  it('joue le fichier à la vitesse choisie, sans la voix du téléphone', () => {
    const { result } = start();
    expect(audio()).toMatchObject({
      src: '/audio/one.mp3',
      playbackRate: 0.75,
      defaultPlaybackRate: 0.75,
    });
    act(() => result.current.setRate(1.5));
    expect(audio().playbackRate).toBe(1.5);
    expect(spoken.map((u) => u.text).filter(Boolean)).toEqual([]);
  });

  it('changer la vitesse ne reprend pas le fichier, et la réplique suivante la garde', () => {
    const { result } = start();
    act(() => result.current.setRate(2));
    expect(audio().play).toHaveBeenCalledTimes(1);
    act(() => audio().onended?.());
    act(() => void vi.advanceTimersByTime(1000));
    expect(audio()).toMatchObject({ src: '/audio/two.mp3', playbackRate: 2 });
  });

  it('joue le son de la réplique au prénom, sinon la voix du téléphone', () => {
    const hook = renderHook(() => useLinePlayer(["I'm Awa.", 'phone only']));
    act(() => hook.result.current.play());
    expect(audio().src).toBe('blob:awa');
    act(() => audio().onended?.());
    act(() => void vi.advanceTimersByTime(1000));
    expect(last().text).toBe('phone only');
  });

  it('enchaîne sur le même élément, puis passe à la voix du téléphone', () => {
    start();
    // Énoncé vide au premier toucher : iOS n'autorise la voix qu'après un geste.
    expect(spoken.map((u) => u.text)).toEqual(['']);
    act(() => audio().onended?.());
    act(() => void vi.advanceTimersByTime(1000));
    expect(audio().src).toBe('/audio/two.mp3');
    act(() => audio().onended?.());
    act(() => void vi.advanceTimersByTime(1000));
    expect(last().text).toBe('phone only');
    expect(Clip.all).toHaveLength(1);
  });

  it('Pause et départ de l’écran arrêtent le fichier ; sa fin annulée n’avance pas', () => {
    const { result, unmount } = start();
    const ended = audio().onended;
    act(() => result.current.pause());
    expect(audio().pause).toHaveBeenCalled();
    act(() => ended?.());
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current).toMatchObject({ index: 0, playing: false });
    act(() => result.current.play());
    audio().pause.mockClear();
    unmount();
    expect(audio().pause).toHaveBeenCalled();
  });

  it("avancée d'un fichier : -1 tant que sa durée est inconnue", () => {
    const { result } = start();
    expect(result.current.progress()).toBe(-1);
    Object.assign(audio(), { duration: 4, currentTime: 1 });
    expect(result.current.progress()).toBe(0.25);
  });

  it('fichier illisible : la lecture se met en pause', () => {
    const { result } = start();
    act(() => audio().onerror?.());
    expect(result.current).toMatchObject({ index: 0, playing: false });
  });

  it('lecture refusée : la lecture se met en pause', async () => {
    const { result } = renderHook(() => useLinePlayer(recorded));
    act(() => result.current.play());
    audio().play.mockReturnValueOnce(Promise.reject(new Error('refus')));
    await act(async () => result.current.replay());
    expect(result.current.playing).toBe(false);
  });

  it('départ sur une réplique sans fichier : l’audio est débloqué pendant le toucher', async () => {
    const { result } = renderHook(() => useLinePlayer(['phone only', 'clip two']));
    await act(async () => result.current.play());
    expect(audio()).toMatchObject({ src: '/audio/two.mp3', muted: true });
    expect(audio().pause).toHaveBeenCalled();
    act(() => last().onend?.());
    act(() => void vi.advanceTimersByTime(1000));
    expect(audio().muted).toBe(false);
    expect(Clip.all).toHaveLength(1);
  });

  it('interruption (appel, écouteurs retirés) : la lecture passe en pause, pas la fin du fichier', () => {
    const { result } = start();
    audio().ended = true;
    act(() => audio().onpause?.());
    expect(result.current.playing).toBe(true);
    audio().ended = false;
    act(() => audio().onpause?.());
    expect(result.current.playing).toBe(false);
  });

  it('sans voix anglaise, une réplique enregistrée reste écoutable', () => {
    voices = [{ lang: 'fr-FR' }];
    const { result } = renderHook(() => useLinePlayer(recorded));
    expect(result.current.voiceAvailable).toBe(true);
    act(() => result.current.next());
    act(() => result.current.next());
    expect(result.current.voiceAvailable).toBe(false);
  });

  it("donne l'avancée de la voix du téléphone, de 0 à 1, et -1 à l'arrêt", () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { result } = setup();
    expect(result.current.progress()).toBe(-1);
    act(() => result.current.play());
    expect(result.current.progress()).toBe(0);
    now.mockReturnValue(1100);
    const early = result.current.progress();
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(1);
    now.mockReturnValue(60000);
    expect(result.current.progress()).toBe(1);
    act(() => result.current.pause());
    expect(result.current.progress()).toBe(-1);
    now.mockRestore();
  });

  it('donne la bouche de la voix, et rien quand elle se tait', () => {
    const { result } = setup();
    expect(result.current.mouth()).toBeNull();
    act(() => result.current.play());
    // Voix du téléphone : première lettre du premier mot.
    expect(result.current.mouth()).toEqual([0.78, 0.82]);
    act(() => result.current.pause());
    expect(result.current.mouth()).toBeNull();
  });

  it('suit la piste de bouche d’une voix enregistrée', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { result } = renderHook(() => useLinePlayer(['clip one']));
    act(() => result.current.play());
    expect(result.current.mouth()).toEqual([0.9, 0.12]);
    vi.restoreAllMocks();
  });
});

describe('tour de l’élève', () => {
  it('attend après la réplique marquée puis reprend', () => {
    const { result } = renderHook(() => useLinePlayer(texts, undefined, [true, false, true]));
    act(() => result.current.play());
    finish();
    expect(result.current.held).toBe(true);
    expect(result.current.index).toBe(0);
    act(() => result.current.resume());
    expect(result.current.held).toBe(false);
    expect(last().text).toBe('two');
    finish();
    finish();
    expect(result.current.held).toBe(true);
    act(() => result.current.resume());
    expect(result.current.ended).toBe(true);
  });
});
