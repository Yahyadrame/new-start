'use client';

import type { Episode } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { Mic, Square, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { LevelAnswerError, transcribeAnswer } from '../../shared/speech/transcribe';
import { canRecord, useRecorder } from '../../shared/speech/use-recorder';
import { useVoiceConsent } from '../../shared/voice-consent/use-voice-consent';
import { compareWords } from './compare-words';
import { useLinePlayer } from './use-line-player';

const t = fr.series.repeat;
type Line = Episode['lines'][number];

/** Étape « Répéter » : dire une réplique et voir les mots reconnus (NS-403). */
export function RepeatLines({ lines, name }: Readonly<{ lines: Episode['lines']; name: string }>) {
  const [index, setIndex] = useState(0);
  return (
    <section className="flex flex-col gap-3">
      <p className="text-[13px] text-text-muted">
        {fr.series.player.position
          .replace('{n}', String(index + 1))
          .replace('{total}', String(lines.length))}
      </p>
      {/* `key` : changer de réplique coupe le son et le micro, et oublie le résultat. */}
      <Attempt key={index} line={lines[index] as Line} name={name} />
      <div className="flex justify-between gap-3">
        <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {fr.series.cards.previous}
        </Button>
        <Button
          variant="outline"
          disabled={index === lines.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          {fr.series.cards.next}
        </Button>
      </div>
    </section>
  );
}

function Attempt({ line, name }: Readonly<{ line: Line; name: string }>) {
  const fill = (text: string) => text.replaceAll('[prénom]', name);
  const player = useLinePlayer([fill(line.en)]);
  const recorder = useRecorder();
  const token = useRef('');
  const consent = useVoiceConsent(() => token.current, t.consent);
  // La référence bloque le second appui avant même le nouveau rendu.
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [words, setWords] = useState<ReturnType<typeof compareWords> | null>(null);
  const [error, setError] = useState('');

  const start = async () => {
    setError('');
    if (!canRecord()) return setError(t.denied);
    const session = await ensureSession();
    if (!session) return setError(t.unavailable);
    token.current = session.accessToken;
    if (!(await consent.ensure())) return;
    player.pause();
    setWords(null);
    if (!(await recorder.start())) setError(t.denied);
  };

  const send = async () => {
    setSending(true);
    const audio = await recorder.stop();
    const heard = audio ? (await transcribeAnswer(token.current, audio)).trim() : '';
    // Un silence revient souvent en « ... » : sans lettre ni chiffre, rien n'a été entendu.
    if (!/[\p{L}\p{N}]/u.test(heard)) return setError(t.empty);
    setWords(compareWords(fill(line.en), heard, name));
  };

  const onMic = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await (recorder.recording ? send() : start());
    } catch (e) {
      if (e instanceof LevelAnswerError && e.status === 403) consent.forget();
      setError(t.unavailable);
    } finally {
      lock.current = false;
      setBusy(false);
      setSending(false);
    }
  };

  const idle = words ? t.retry : t.start;
  const Icon = recorder.recording ? Square : Mic;
  return (
    <div className="flex flex-col items-center gap-3 text-center wrap-break-word">
      <p className="text-[13px] font-semibold text-text-muted">
        {fr.series.speakers[line.speaker]}
      </p>
      <p lang="en" className="text-xl">
        {fill(line.en)}
      </p>
      <p className="text-[15px] text-text-muted">{fill(line.fr)}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          variant="outline"
          // Pendant l'enregistrement, le micro capterait le modèle.
          disabled={!player.voiceAvailable || recorder.recording}
          onClick={player.replay}
        >
          <Volume2 aria-hidden="true" className="size-4" />
          {t.model}
        </Button>
        {/* `aria-disabled` et non `disabled` : le focus reste sur le bouton ; `lock` bloque. */}
        <Button
          aria-disabled={busy}
          className="aria-disabled:opacity-50"
          onClick={() => void onMic()}
        >
          <Icon aria-hidden="true" className="size-4" />
          {recorder.recording ? t.stop : idle}
        </Button>
      </div>
      {player.voiceAvailable ? null : (
        <p className="text-[13px] text-text-muted">{fr.series.player.noVoice}</p>
      )}
      <div aria-live="polite" className="flex flex-col gap-2">
        {sending && <p className="text-text-muted">{t.sending}</p>}
        {error && <p>{error}</p>}
        {recorder.timedOut && !busy && !recorder.recording && <p>{t.tooLong}</p>}
        {words && <Result words={words} />}
      </div>
      {consent.dialog}
    </div>
  );
}

function Result({ words }: Readonly<{ words: ReturnType<typeof compareWords> }>) {
  return (
    <>
      <p lang="en" className="flex flex-wrap justify-center gap-x-1.5 text-xl">
        {words.map(({ word, recognized }, i) =>
          recognized ? (
            <span key={i}>{word}</span>
          ) : (
            <span key={i} className="font-semibold">
              <span className="underline decoration-wavy underline-offset-4">{word}</span>{' '}
              <span lang="fr" className="sr-only">
                {t.missedWord}
              </span>
            </span>
          ),
        )}
      </p>
      <p className="text-[13px] text-text-muted">
        {words.every((w) => w.recognized) ? t.allRecognized : t.someMissed}
      </p>
    </>
  );
}
