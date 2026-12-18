import type { Episode } from '@newstart/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import manifest from './audio-manifest.json';
import recordedMouths from './audio-mouths.json';
import { mouthAt, timeLine, trackMouth, type Mouth } from '../../shared/character/visemes';
import { nameRecording } from './name-lines';

// Texte anglais → fichier enregistré (`pnpm --filter @newstart/ai audio`).
const files = manifest as Record<string, string | undefined>;

const mouths = recordedMouths as Record<string, string | undefined>;

const recording = (text: string | undefined) =>
  text ? (nameRecording(text) ?? files[text]) : undefined;

/** Vrai si une voix préparée existe pour ce texte. */
export const hasRecording = (text: string) => !!recording(text);

const synth = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);

export const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export type Rate = (typeof RATES)[number];
type Speaker = Episode['lines'][number]['speaker'];

// Seconde voix : britannique et connue pour sonner juste. iOS range des voix gadgets sous la même
// langue, d'où le choix par nom ; Android traduit les noms mais n'en a qu'une.
const secondVoice = (voices: readonly SpeechSynthesisVoice[]) => {
  const british = voices.filter((v) => /^en[-_]GB/i.test(v.lang));
  const known = british.find((v) => /daniel|google uk english/i.test(v.name));
  return known ?? (british.length === 1 ? british[0] : undefined);
};

const SILENCE = 1000;

/** Lit des répliques une à une : fichier préparé, sinon voix du navigateur (NS-403). */
export function useLinePlayer(
  texts: readonly string[],
  speakers?: readonly Speaker[],
  /** Répliques après lesquelles la lecture attend l'élève. */
  holds?: readonly boolean[],
) {
  const [held, setHeld] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rate, setRate] = useState<Rate>(0.75);
  const [voiceAvailable, setVoiceAvailable] = useState(true);
  // Lue par les enchaînements déjà programmés, qui doivent suivre un changement de vitesse.
  const speedRef = useRef<Rate>(rate);
  // La lecture en cours : les rappels d'une lecture annulée sont ignorés.
  const current = useRef<object | null>(null);
  // Un seul élément audio : iOS n'autorise la suite que sur celui touché en premier.
  const player = useRef<HTMLAudioElement | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Début et vitesse de la réplique lue par la voix du téléphone, qui ne dit pas où elle en est.
  const spoken = useRef({ at: 0, speed: 1 });

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    current.current = null;
    player.current?.pause();
    synth()?.cancel();
  }, []);

  // Fin d'une réplique : silence puis la suivante, sauf si c'est à l'élève de parler.
  const advance = (at: number) => {
    if (holds?.[at]) {
      setPlaying(false);
      setHeld(at);
    } else if (at < texts.length - 1) {
      timer.current = setTimeout(() => {
        setIndex(at + 1);
        speak(at + 1, speedRef.current);
      }, SILENCE);
    } else {
      setPlaying(false);
      setEnded(true);
    }
  };

  const playFile = (file: string, at: number, speed: number) => {
    stop();
    const audio = (player.current ??= new Audio());
    const token = {};
    const fail = () => {
      if (current.current === token) setPlaying(false);
    };
    audio.muted = false;
    audio.src = file;
    // Changer de source remet la vitesse par défaut.
    audio.defaultPlaybackRate = speed;
    audio.playbackRate = speed;
    audio.onended = () => {
      if (current.current === token) advance(at);
    };
    audio.onerror = fail;
    // Appel, Siri, écouteurs retirés : iOS met en pause sans nous le demander.
    audio.onpause = () => {
      if (!audio.ended) fail();
    };
    current.current = token;
    setPlaying(true);
    audio.play().catch(fail);
  };

  // Appelé depuis le clic : iOS refuse le son en dehors d'un geste.
  const speak = (at: number, speed: number) => {
    const file = recording(texts[at]);
    if (file) return playFile(file, at, speed);
    const voice = synth();
    if (!voice) return;
    stop();
    const utterance = new SpeechSynthesisUtterance(texts[at]);
    utterance.lang = 'en-US';
    utterance.rate = speed;
    // Une personne sur deux, dans l'ordre d'entrée en scène ; les autres gardent la voix par défaut.
    const speaker = speakers?.[at];
    if (speaker && [...new Set(speakers)].indexOf(speaker) % 2) {
      const second = secondVoice(voice.getVoices());
      if (second) {
        utterance.voice = second;
        utterance.lang = second.lang;
      }
    }
    utterance.onend = () => {
      if (current.current === utterance) advance(at);
    };
    utterance.onerror = () => {
      if (current.current === utterance) setPlaying(false);
    };
    current.current = utterance;
    spoken.current = { at: performance.now(), speed };
    setPlaying(true);
    voice.speak(utterance);
  };

  const go = (at: number) => {
    setHeld(null);
    setIndex(at);
    setEnded(false);
    if (playing) speak(at, rate);
  };

  useEffect(() => {
    const voice = synth();
    if (!voice) return setVoiceAvailable(false);
    const check = () => {
      const voices = voice.getVoices(); // vide tant que le navigateur charge
      setVoiceAvailable(!voices.length || voices.some((v) => v.lang.startsWith('en')));
    };
    check();
    voice.addEventListener('voiceschanged', check);
    return () => {
      voice.removeEventListener('voiceschanged', check);
      stop();
    };
  }, [stop]);

  const play = () => {
    setHeld(null);
    setEnded(false);
    speak(index, rate);
    // iOS ne débloque que pendant un toucher : on amorce aussi l'autre source de son.
    const file = texts.map(recording).find(Boolean);
    if (recording(texts[index])) {
      if (texts.some((text) => !recording(text))) synth()?.speak(new SpeechSynthesisUtterance(''));
    } else if (file && !player.current) {
      const audio = (player.current = new Audio());
      audio.muted = true;
      audio.src = file;
      audio.play().then(
        () => {
          if (audio.muted) audio.pause();
        },
        () => {},
      );
    }
  };

  /** Avancée de la voix dans la réplique, de 0 à 1 ; -1 quand rien n'est lu. */
  const progress = useCallback(() => {
    if (!playing) return -1;
    const audio = player.current;
    if (recording(texts[index]) && audio && audio.duration > 0) {
      return Math.min(1, audio.currentTime / audio.duration);
    }
    const { at, speed } = spoken.current;
    const total = timeLine(texts[index] ?? '').total / speed;
    return Math.min(1, (performance.now() - at) / 1000 / total);
  }, [playing, index, texts]);

  /** Bouche de la personne qui parle ; `null` quand rien n'est lu. */
  const mouth = useCallback((): Mouth | null => {
    if (!playing) return null;
    const text = texts[index] ?? '';
    const track = mouths[text];
    // Voix enregistrée : la piste suit le fichier. Sinon la bouche est devinée lettre par lettre.
    if (track && player.current) return trackMouth(track, player.current.currentTime);
    const line = timeLine(text);
    return mouthAt(line, progress() * line.total);
  }, [playing, index, texts, progress]);

  /** Après le tour de l'élève, depuis un toucher : la réplique suivante part. */
  const resume = () => {
    setHeld(null);
    if (index >= texts.length - 1) return setEnded(true);
    setIndex(index + 1);
    speak(index + 1, rate);
  };

  return {
    index,
    /** La vidéo attend que l'élève redise la réplique. */
    held: held === index && !playing,
    resume,
    playing,
    progress,
    mouth,
    ended,
    rate,
    voiceAvailable: voiceAvailable || !!recording(texts[index]),
    play,
    pause: () => {
      stop();
      setPlaying(false);
    },
    replay: play,
    go,
    next: () => {
      if (index < texts.length - 1) return go(index + 1);
      stop();
      setPlaying(false);
      setEnded(true);
    },
    previous: () => go(Math.max(index - 1, 0)),
    setRate: (speed: Rate) => {
      setRate(speed);
      speedRef.current = speed;
      if (!playing) return;
      // Un fichier change de vitesse sans repartir du début ; la voix du téléphone ne le peut pas.
      if (recording(texts[index]) && player.current) {
        player.current.defaultPlaybackRate = speed;
        player.current.playbackRate = speed;
      } else speak(index, speed);
    },
  };
}
