import { useCallback, useEffect, useRef, useState } from 'react';

const synth = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);

/** Lit des répliques une à une avec la voix du navigateur (NS-403). */
export function useLinePlayer(texts: readonly string[]) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rate, setRate] = useState<1 | 0.75>(1);
  const [voiceAvailable, setVoiceAvailable] = useState(true);
  // L'énoncé en cours : les rappels d'un énoncé annulé sont ignorés.
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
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
    utterance.onend = () => {
      if (current.current !== utterance) return;
      if (at < texts.length - 1) {
        setIndex(at + 1);
        speak(at + 1, speed);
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

  return {
    index,
    playing,
    ended,
    rate,
    voiceAvailable,
    play: () => {
      setEnded(false);
      speak(index, rate);
    },
    pause: () => {
      stop();
      setPlaying(false);
    },
    replay: () => {
      setEnded(false);
      speak(index, rate);
    },
    next: () => {
      if (index < texts.length - 1) return go(index + 1);
      stop();
      setPlaying(false);
      setEnded(true);
    },
    previous: () => go(Math.max(index - 1, 0)),
    toggleRate: () => {
      const speed = rate === 1 ? 0.75 : 1;
      setRate(speed);
      if (playing) speak(index, speed);
    },
  };
}
