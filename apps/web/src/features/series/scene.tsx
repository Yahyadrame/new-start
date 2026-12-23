'use client';

import { SCENE_REPLY_MAX, SCENE_TURNS, type Episode, type SceneReply } from '@newstart/shared';
import { Button, Input } from '@newstart/ui';
import { Languages, Mic, Square, Volume2 } from 'lucide-react';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { LevelAnswerError, transcribeAnswer } from '../../shared/speech/transcribe';
import { canRecord, useRecorder } from '../../shared/speech/use-recorder';
import { useVoiceConsent } from '../../shared/voice-consent/use-voice-consent';
import { SceneError, sendScene, translateScene } from './scene-api';
import { KaraokeLine } from './karaoke-line';
import { hasRecording, useLinePlayer } from './use-line-player';

const t = fr.series.scene;
const BUBBLE = 'max-w-[85%] rounded-2xl border border-line bg-surface-1 px-4 py-2 text-base';
const mic = fr.series.repeat;

interface Turn {
  role: 'ai' | 'user';
  text: string;
  speaker: keyof typeof fr.series.speakers;
  fix?: SceneReply['fix'];
  /** Message de soutien, en français : jamais lu par la voix anglaise. */
  support?: true | undefined;
}

interface Props {
  episode: Episode;
  step: 'act' | 'free';
  name: string;
  onNext?: () => void;
  /** La dernière réplique est arrivée. */
  onDone?: () => void;
  /** La scène ne peut pas répondre : réseau, limite du jour ou panne. */
  onBlocked?: () => void;
}

/** Étapes « Jouer » et « Libre » : une courte conversation avec le personnage (NS-403). */
export function Scene(props: Readonly<Props>) {
  const [run, setRun] = useState(0);
  // `key` : recommencer démonte la scène, sa réponse en route est ignorée.
  return <Conversation key={run} {...props} onRestart={() => setRun(run + 1)} />;
}

function Conversation({
  episode,
  step,
  name,
  onNext,
  onDone,
  onBlocked,
  onRestart,
}: Readonly<Props & { onRestart: () => void }>) {
  const fill = (text: string) => text.replaceAll('[prénom]', name);
  const part = step === 'act' ? episode.roleplay : episode.variant;
  const goal = step === 'act' ? episode.roleplay.goal : episode.variant.prompt;
  const total = SCENE_TURNS[step];
  const [turns, setTurns] = useState<Turn[]>(() => [
    { role: 'ai', text: fill(part.opening), speaker: part.aiRoles[0] as Turn['speaker'] },
  ]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState<'' | 'send' | 'mic' | 'help'>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [support, setSupport] = useState(false);
  const recorder = useRecorder();
  const token = useRef('');
  const consent = useVoiceConsent(() => token.current, mic.consent);
  // La référence bloque le second appui avant même le nouveau rendu.
  const lock = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const id = useId();

  const count = turns.filter((turn) => turn.role === 'user').length;
  const over = support || count === total;

  const signIn = async () => {
    const session = await ensureSession();
    token.current = session?.accessToken ?? '';
    return !!session;
  };

  const translate = async (text: string) => {
    if (!(await signIn())) throw new SceneError(401);
    return translateScene(token.current, episode.id, { text, to: 'fr' });
  };

  const run = async (kind: 'send' | 'mic' | 'help', action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    try {
      await action();
    } finally {
      lock.current = false;
      setBusy('');
    }
  };

  const send = async (text: string) => {
    setError('');
    setNote('');
    try {
      if (!(await signIn())) return setError(t.error);
      const history = turns.map(({ role, text }) => ({ role, text: text.slice(0, 600) }));
      const res = await sendScene(token.current, episode.id, {
        step,
        turns: [...history, { role: 'user', text }],
      });
      if (!alive.current) return;
      setTurns([
        ...turns,
        { role: 'user', text, speaker: 'toi', fix: res.fix },
        { role: 'ai', text: res.reply, speaker: res.speaker, support: res.support },
      ]);
      setDraft('');
      if (res.support) {
        onBlocked?.();
        return setSupport(true);
      }
      if (count + 1 === total) onDone?.();
    } catch (e) {
      if (!alive.current) return;
      const status = e instanceof SceneError ? e.status : 0;
      setError(status === 429 ? t.limit : t.error);
      if (!status || status === 429 || status >= 500) onBlocked?.();
    }
  };

  // Le texte en français devient sa version anglaise, à relire avant d'envoyer.
  const help = async () => {
    setError('');
    try {
      if (!(await signIn())) return setError(t.error);
      const english = await translateScene(token.current, episode.id, { text: draft, to: 'en' });
      if (alive.current) setDraft(english.slice(0, SCENE_REPLY_MAX));
    } catch {
      if (alive.current) setError(t.helpError);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (text) void run('send', () => send(text));
  };

  const record = async () => {
    setNote('');
    if (!canRecord()) return setNote(mic.denied);
    if (!(await signIn())) return setNote(t.noMic);
    if (!(await consent.ensure())) return;
    if (!(await recorder.start())) setNote(mic.denied);
  };

  const transcribe = async () => {
    const audio = await recorder.stop();
    const heard = audio ? (await transcribeAnswer(token.current, audio)).trim() : '';
    // Un silence revient souvent en « ... » : sans lettre ni chiffre, rien n'a été entendu.
    if (!/[\p{L}\p{N}]/u.test(heard)) return setNote(mic.empty);
    setDraft(heard.slice(0, SCENE_REPLY_MAX));
  };

  const onMic = () =>
    void run('mic', async () => {
      try {
        await (recorder.recording ? transcribe() : record());
      } catch (e) {
        if (e instanceof LevelAnswerError && e.status === 403) consent.forget();
        setNote(t.noMic);
      }
    });

  const Icon = recorder.recording ? Square : Mic;
  return (
    <section className="flex flex-col gap-3 wrap-break-word">
      <p className="text-[15px] font-medium">{fill(goal)}</p>
      <p className="text-[13px] text-text-muted">
        {fr.series.player.position.replace('{n}', String(count)).replace('{total}', String(total))}
      </p>
      <ul aria-live="polite" aria-label={t.conversation} className="flex flex-col gap-3">
        {turns.map((turn, i) => (
          <Bubble key={i} turn={turn} muted={recorder.recording} onTranslate={translate} />
        ))}
      </ul>
      {over ? (
        !support && <p role="status">{t.finished}</p>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <label htmlFor={id} className="text-[13px] font-semibold text-text-muted">
            {t.label}
          </label>
          <Input
            id={id}
            lang="en"
            autoComplete="off"
            maxLength={SCENE_REPLY_MAX}
            value={draft}
            readOnly={busy === 'send'}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="flex flex-wrap gap-3">
            {/* `aria-disabled` : le focus reste sur le bouton ; `lock` bloque. */}
            <Button
              type="button"
              variant="outline"
              aria-disabled={!!busy}
              className="aria-disabled:opacity-50"
              onClick={onMic}
            >
              <Icon aria-hidden="true" className="size-4" />
              {recorder.recording ? mic.stop : mic.start}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!draft.trim() || !!busy || recorder.recording}
              onClick={() => void run('help', help)}
            >
              <Languages aria-hidden="true" className="size-4" />
              {t.help}
            </Button>
            <Button type="submit" disabled={!draft.trim() || !!busy || recorder.recording}>
              {error ? t.retry : t.send}
            </Button>
          </div>
        </form>
      )}
      <div aria-live="polite" className="flex flex-col gap-2 text-text-muted">
        {busy === 'send' && <p>{t.sending}</p>}
        {busy === 'help' && <p>{t.translating}</p>}
        {busy === 'mic' && !recorder.recording && <p>{mic.sending}</p>}
        {note && <p>{note}</p>}
        {recorder.timedOut && !busy && !recorder.recording && <p>{mic.tooLong}</p>}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {over && !support && onNext && <Button onClick={onNext}>{t.next}</Button>}
        <Button variant="outline" onClick={onRestart}>
          {t.restart}
        </Button>
      </div>
      {consent.dialog}
    </section>
  );
}

function Bubble({
  turn,
  muted,
  onTranslate,
}: Readonly<{ turn: Turn; muted: boolean; onTranslate: (text: string) => Promise<string> }>) {
  const [french, setFrench] = useState('');
  const [shown, setShown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const toggle = async () => {
    if (shown) return setShown(false);
    setFailed(false);
    if (!french) {
      setLoading(true);
      try {
        setFrench(await onTranslate(turn.text));
      } catch {
        return setFailed(true);
      } finally {
        setLoading(false);
      }
    }
    setShown(true);
  };
  const player = useLinePlayer([turn.text]);
  const own = turn.role === 'user';
  const { pause } = player;
  // Le micro capterait la voix du personnage.
  useEffect(() => {
    if (muted) pause();
  }, [muted]);
  return (
    <li className={`flex flex-col gap-1 ${own ? 'items-end' : 'items-start'}`}>
      <p className="px-1 text-[13px] font-semibold text-text-muted">
        {fr.series.speakers[turn.speaker]}
      </p>
      {own || turn.support ? (
        <p lang={turn.support ? 'fr' : 'en'} className={BUBBLE}>
          {turn.text}
        </p>
      ) : (
        <KaraokeLine text={turn.text} progress={player.progress} className={BUBBLE} />
      )}
      {/* Pas de voix du téléphone ici : sans enregistrement, pas de bouton. */}
      {!own && !turn.support && hasRecording(turn.text) && (
        <Button variant="outline" disabled={muted} onClick={player.replay}>
          <Volume2 aria-hidden="true" className="size-4" />
          {fr.series.cards.listen}
        </Button>
      )}
      {!own && !turn.support && (
        <Button
          variant="outline"
          aria-disabled={loading}
          onClick={() => void (!loading && toggle())}
        >
          <Languages aria-hidden="true" className="size-4" />
          {loading ? t.translating : shown ? t.hideTranslation : t.translate}
        </Button>
      )}
      {shown && (
        <p lang="fr" className="max-w-[85%] px-1 text-[15px] text-text-muted">
          {french}
        </p>
      )}
      {failed && (
        <p role="alert" className="px-1 text-[13px]">
          {t.translateError}
        </p>
      )}
      {turn.fix && (
        <div className="max-w-[85%] px-1 text-right">
          <p className="text-[15px] font-medium">
            <span className="sr-only">{t.better} : </span>
            <span lang="en">{turn.fix.better}</span>
          </p>
          <p className="text-[13px] text-text-muted">{turn.fix.why}</p>
        </div>
      )}
    </li>
  );
}
