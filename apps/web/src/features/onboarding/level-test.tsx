'use client';

import {
  jadeQuestions,
  LEVEL_TEST_LENGTH,
  type LevelResult as Result,
  type QuizLevel,
} from '@newstart/shared';
import { Avatar, AvatarFallback, Button } from '@newstart/ui';
import { Mic, SendHorizontal, Square } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ensureSession, getSession, setSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { getVoiceConsent, setVoiceConsent } from '../../shared/voice-consent/voice-consent-api';
import { VoiceConsentDialog } from '../../shared/voice-consent/voice-consent-dialog';
import { LevelResult } from './level-result';
import { LevelAnswerError, sendLevelAnswer } from './send-level-answer';
import { transcribeAnswer } from '../../shared/speech/transcribe';
import { canRecord, useRecorder } from '../../shared/speech/use-recorder';

const t = fr.level;
type Turn = { from: 'jade' | 'me'; text: string };

const question = (level: QuizLevel, position: number): Turn => ({
  from: 'jade',
  text: jadeQuestions(level)[position - 1]?.text ?? '',
});

/** Après le quiz : deux questions de Jade, réponses écrites ou dites, puis le niveau estimé. */
export function LevelTest({ quizLevel }: { quizLevel: QuizLevel }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [position, setPosition] = useState(1);
  const [turns, setTurns] = useState<Turn[]>(() => [question(quizLevel, 1)]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [listening, setListening] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const recorder = useRecorder();
  const [result, setResult] = useState<Result | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Après un rechargement la mémoire est vide : le cookie rouvre la session avant de renvoyer à l'inscription.
    void ensureSession().then((session) => {
      if (session) setReady(true);
      else router.replace('/signup');
    });
    setMicOn(canRecord());
  }, [router]);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [turns]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    try {
      const token = await accessToken();
      if (!token) return;
      const step = await sendLevelAnswer(token, { position, text, quizLevel });
      setDraft('');
      if (step.done) {
        const session = getSession();
        if (session) setSession({ ...session, user: { ...session.user, level: step.level } });
        setResult(step);
      } else {
        setPosition(step.next);
        setTurns((all) => [...all, { from: 'me', text }, question(quizLevel, step.next)]);
      }
    } catch (err) {
      const status = err instanceof LevelAnswerError ? err.status : 0;
      if (status === 401) return router.replace('/signup');
      setError(
        status === 503
          ? t.errors.unavailable
          : status === 409
            ? t.errors.incomplete
            : t.errors.server,
      );
    } finally {
      setBusy(false);
    }
  }

  /** Jeton encore valable, renouvelé au besoin ; sans session, retour à l'inscription. */
  async function accessToken() {
    const session = await ensureSession();
    if (!session) router.replace('/signup');
    return session?.accessToken ?? null;
  }

  async function record() {
    setError(null);
    if (!(await recorder.start())) return setError(t.voice.errors.denied);
  }

  async function onMic() {
    if (recorder.recording) {
      setListening(true);
      try {
        const token = await accessToken();
        const audio = await recorder.stop();
        const text = audio && token ? (await transcribeAnswer(token, audio)).trim() : '';
        if (text) setDraft((d) => (d ? `${d} ${text}` : text));
        else setError(t.voice.errors.empty);
      } catch {
        setError(t.voice.errors.transcribe);
      } finally {
        setListening(false);
      }
      return;
    }
    try {
      const token = await accessToken();
      if (!token) return;
      if (await getVoiceConsent(token)) return record();
      setAsking(true);
    } catch {
      setError(t.voice.errors.transcribe);
    }
  }

  async function onConsent(accepted: boolean) {
    setAsking(false);
    if (!accepted) return;
    try {
      const token = await accessToken();
      if (!token) return;
      await setVoiceConsent(token, true);
      await record();
    } catch {
      setError(t.voice.errors.transcribe);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    e.currentTarget.form?.requestSubmit();
  }

  if (!ready) return null;
  // ponytail: l'écran Discussions (NS-108) n'existe pas encore ; « Commencer » renvoie à l'accueil en attendant.
  if (result) return <LevelResult result={result} onStart={() => router.push('/chats')} />;

  const label = busy && position === LEVEL_TEST_LENGTH ? t.evaluating : t.sending;
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em]">
          {t.title}
        </h1>
        <p className="text-[15px] text-text-muted">{t.intro}</p>
      </div>
      <div role="log" aria-label={t.chatLabel} className="flex flex-1 flex-col gap-3">
        {turns.map(({ from, text }, i) => (
          <div key={i} className={from === 'me' ? 'flex justify-end' : 'flex items-end gap-2'}>
            {from === 'jade' && (
              <Avatar className="size-8">
                <AvatarFallback aria-hidden="true">J</AvatarFallback>
              </Avatar>
            )}
            <p
              className={
                from === 'me'
                  ? 'max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-[15px] text-on-accent'
                  : 'max-w-[85%] rounded-2xl rounded-bl-md bg-surface-1 px-4 py-2.5 text-[15px]'
              }
            >
              <span className="sr-only">{from === 'me' ? t.me : t.jade} : </span>
              {text}
            </p>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={onSubmit} className="sticky bottom-0 flex flex-col gap-2 bg-bg pt-2 pb-1">
        <p className="text-[13px] text-text-muted">
          {t.progress
            .replace('{n}', String(position))
            .replace('{total}', String(LEVEL_TEST_LENGTH))}
        </p>
        <p role="alert" className="text-[13px] text-danger empty:hidden">
          {error}
        </p>
        <div className="flex items-end gap-2">
          <textarea
            aria-label={t.answerLabel}
            rows={1}
            maxLength={1000}
            value={draft}
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            className="max-h-40 min-h-11 w-full resize-none rounded-3xl border border-line bg-surface-1 px-4 py-2.5 text-[15px] text-text [field-sizing:content] placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text disabled:opacity-50"
          />
          {micOn && (
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={recorder.recording ? t.voice.stop : t.voice.start}
              aria-pressed={recorder.recording}
              disabled={busy || listening}
              onClick={onMic}
            >
              {recorder.recording ? (
                <Square aria-hidden="true" size={20} />
              ) : (
                <Mic aria-hidden="true" size={20} />
              )}
            </Button>
          )}
          <Button
            type="submit"
            size="icon"
            aria-label={busy ? label : t.send}
            disabled={busy || !draft.trim()}
          >
            <SendHorizontal aria-hidden="true" size={20} />
          </Button>
        </div>
        {(busy || listening || recorder.recording) && (
          <p role="status" className="text-[13px] text-text-muted">
            {recorder.recording ? t.voice.recording : listening ? t.voice.transcribing : label}
          </p>
        )}
      </form>
      <VoiceConsentDialog
        texts={t.voice.consent}
        open={asking}
        onAccept={() => onConsent(true)}
        onDecline={() => onConsent(false)}
      />
    </div>
  );
}
