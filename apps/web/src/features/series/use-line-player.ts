import type { Episode } from '@newstart/shared';
import { useCallback, useEffect, useRef, useState } from 'react';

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

/** Lit des répliques une à une avec la voix du navigateur (NS-403). */
export function useLinePlayer(texts: readonly string[], speakers?: readonly Speaker[]) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rate, setRate] = useState<Rate>(0.75);
  const [voiceAvailable, setVoiceAvailable] = useState(true);
  // L'énoncé en cours : les rappels d'un énoncé annulé sont ignorés.
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    current.current = null;
    synth()?.cancel();
  }, []);

  // Appelé depuis le clic : iOS refuse la voix en dehors d'un geste.
  const speak = (at: number, speed: number) => {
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
      if (current.current !== utterance) return;
      if (at < texts.length - 1) {
        timer.current = setTimeout(() => {
          setIndex(at + 1);
          speak(at + 1, speed);
        }, SILENCE);
      } else {
        setPlaying(false);
        setEnded(true);
      }
    };
    utterance.onerror = () => {
      if (current.current === utterance) setPlaying(false);
    };
    current.current = utterance;
    setPlaying(true);
    voice.speak(utterance);
  };

  const go = (at: number) => {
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
    setEnded(false);
    speak(index, rate);
  };

  return {
    index,
    playing,
    ended,
    rate,
    voiceAvailable,
    play,
    pause: () => {
      stop();
      setPlaying(false);
    },
    replay: play,
    next: () => {
      if (index < texts.length - 1) return go(index + 1);
      stop();
      setPlaying(false);
      setEnded(true);
    },
    previous: () => go(Math.max(index - 1, 0)),
    setRate: (speed: Rate) => {
      setRate(speed);
      if (playing) speak(index, speed);
    },
  };
}
