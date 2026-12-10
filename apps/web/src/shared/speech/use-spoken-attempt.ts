'use client';

import { useRef, useState } from 'react';
import { ensureSession } from '../auth/session';
import { useVoiceConsent } from '../voice-consent/use-voice-consent';
import { compareWords } from './compare-words';
import { LevelAnswerError, transcribeAnswer } from './transcribe';
import { canRecord, useRecorder } from './use-recorder';

interface Options {
  /** La phrase à dire. */
  expected: string;
  /** Mots à ne pas juger (le prénom). */
  ignore?: string;
  texts: {
    consent: Parameters<typeof useVoiceConsent>[1];
    denied: string;
    unavailable: string;
    empty: string;
  };
  /** Juste avant d'ouvrir le micro : couper le son en cours. */
  onStart?: () => void;
}

/** Dire une phrase au micro et voir les mots reconnus (série NS-403, jeux NS-311). */
export function useSpokenAttempt({ expected, ignore, texts, onStart }: Options) {
  const recorder = useRecorder();
  const token = useRef('');
  const consent = useVoiceConsent(() => token.current, texts.consent);
  // La référence bloque le second appui avant même le nouveau rendu.
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [words, setWords] = useState<ReturnType<typeof compareWords> | null>(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);

  const start = async () => {
    setError('');
    if (!canRecord()) return setError(texts.denied);
    const session = await ensureSession();
    if (!session) return setError(texts.unavailable);
    token.current = session.accessToken;
    if (!(await consent.ensure())) return;
    onStart?.();
    setWords(null);
    if (!(await recorder.start())) setError(texts.denied);
  };

  const send = async () => {
    setSending(true);
    const audio = await recorder.stop();
    const heard = audio ? (await transcribeAnswer(token.current, audio)).trim() : '';
    // Un silence revient souvent en « ... » : sans lettre ni chiffre, rien n'a été entendu.
    if (!/[\p{L}\p{N}]/u.test(heard)) return setError(texts.empty);
    setWords(compareWords(expected, heard, ignore));
    setTries((n) => n + 1);
  };

  const onMic = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await (recorder.recording ? send() : start());
    } catch (e) {
      if (e instanceof LevelAnswerError && e.status === 403) consent.forget();
      setError(texts.unavailable);
    } finally {
      lock.current = false;
      setBusy(false);
      setSending(false);
    }
  };

  return {
    recording: recorder.recording,
    timedOut: recorder.timedOut,
    busy,
    sending,
    words,
    tries,
    error,
    onMic,
    consentDialog: consent.dialog,
  };
}
