'use client';

import type {
  MatchQuestion,
  MissingWordQuestion,
  StressQuestion,
  TrueFalseQuestion,
} from '@newstart/shared';
import { Button, Skeleton } from '@newstart/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import {
  type GameOutcome,
  fetchStreak,
  matchQuestions,
  missingWordQuestions,
  stressQuestions,
  flushOutbox,
  sendMissed,
  sendResult,
  trueFalseQuestions,
} from './games-api';
import { DailyChallenge } from './daily-challenge';
import { GameLogo, type GameLogoName } from './game-logo';
import { ListenGame } from './listen-game';
import { MatchGame } from './match-game';
import { MissingWordGame } from './missing-word-game';
import { ReviewSession } from './review-session';
import { SayItGame } from './say-it-game';
import { StressGame } from './stress-game';
import { TimeAttackGame } from './time-attack-game';
import { TrueFalseGame } from './true-false-game';

const t = fr.games;
const GAMES = [
  { mode: 'true-false', key: 'trueFalse' },
  { mode: 'match', key: 'match' },
  { mode: 'missing-word', key: 'missingWord' },
  { mode: 'listen', key: 'listen' },
  { mode: 'stress', key: 'stress' },
  { mode: 'say-it', key: 'sayIt' },
  { mode: 'time-attack', key: 'timeAttack' },
] as const;
type Mode = (typeof GAMES)[number]['mode'];
const TITLES: Record<Mode, string> = {
  'true-false': t.modes.trueFalse,
  match: t.modes.match,
  'missing-word': t.modes.missingWord,
  listen: t.modes.listen,
  stress: t.modes.stress,
  'say-it': t.modes.sayIt,
  'time-attack': t.modes.timeAttack,
};
// Annoncés avec leur logo, pas encore jouables.
const SOON = ['line', 'dictation'] as const;
const rowClass = 'flex items-center gap-3 border-b border-line py-3.5 last:border-0';
// Référence stable : React ne l'appelle qu'au montage de l'élément.
const focusOnMount = (element: HTMLElement | null) => element?.focus();
// Sur mobile, la partie s'ouvre sous les cartes : on la remonte pour voir les réponses.
const revealOnMount = (element: HTMLElement | null) => {
  focusOnMount(element);
  element?.scrollIntoView?.({ block: 'start' });
};

/** Le logo, le nom et la phrase d'un jeu ; l'action de la ligne vient à droite. */
function GameRow({ game, name, hint }: { game: GameLogoName; name: string; hint: string }) {
  return (
    <>
      <GameLogo game={game} className="size-16 shrink-0" />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">{name}</h3>
        <p className="mt-0.5 text-[13px] leading-snug text-text-muted">{hint}</p>
      </div>
    </>
  );
}

/** Onglet Jeux de « Jouer » : défi du jour, révisions et parties (Vrai ou faux, Associer, chrono). */
export function GamesTab() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  // Le dernier jeu quitté : son bouton « Jouer » reprend le focus au retour.
  const [left, setLeft] = useState<Mode | null>(null);
  const [questions, setQuestions] = useState<
    TrueFalseQuestion[] | MatchQuestion[] | MissingWordQuestion[] | StressQuestion[] | null
  >(null);
  const [round, setRound] = useState(0);
  const [xp, setXp] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [streak, setStreak] = useState<number | null>(null);

  // La série est un plus : sans elle, l'écran ne montre simplement pas la ligne.
  useEffect(() => {
    void (async () => {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      await flushOutbox(session.accessToken);
      setStreak(await fetchStreak(session.accessToken).catch(() => null));
    })();
  }, [router, round, mode]);

  // Au retour du réseau, les résultats gardés hors connexion partent (NS-305).
  useEffect(() => {
    const sync = () => void ensureSession().then((s) => s && flushOutbox(s.accessToken));
    window.addEventListener('online', sync);
    return () => window.removeEventListener('online', sync);
  }, []);

  useEffect(() => {
    setQuestions(null);
    if (!mode) return;
    // Un jeu quitté avant la réponse ne doit pas remplir le suivant.
    let stale = false;
    void (async () => {
      const session = await ensureSession();
      if (!session) return;
      try {
        const fetchQuestions = {
          match: matchQuestions,
          'missing-word': missingWordQuestions,
          // mêmes phrases que Mot manquant : on entend la phrase entière
          listen: missingWordQuestions,
          stress: stressQuestions,
          // phrases de Mot manquant, dites en entier
          'say-it': missingWordQuestions,
          'true-false': trueFalseQuestions,
          'time-attack': trueFalseQuestions,
        }[mode];
        // Dis-le reste court : chaque essai compte dans la limite de transcriptions du jour.
        const count = { 'time-attack': 20, 'say-it': 5 }[mode as string];
        const loaded = await fetchQuestions(session.accessToken, count);
        if (!stale) setQuestions(loaded);
      } catch {
        if (!stale) setError(true);
      }
    })();
    return () => {
      stale = true;
    };
  }, [router, round, mode]);

  const show = (next: Mode | null) => {
    setError(false);
    setQuestions(null);
    setXp(null);
    setLeft(mode);
    setMode(next);
  };
  const replay = useCallback(() => {
    setXp(null);
    setRound((r) => r + 1);
  }, []);
  // XP et cartes de révision sont un bonus : si l'envoi échoue, la partie n'en souffre pas.
  const finish = useCallback(async ({ correct, missedIds }: GameOutcome) => {
    const session = await ensureSession();
    if (!session) return;
    await sendMissed(session.accessToken, missedIds).catch(() => undefined);
    setXp(await sendResult(session.accessToken, correct).catch(() => null));
  }, []);

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-4">
        {streak !== null && (
          <p className="text-[15px] text-text-muted">
            {streak > 0
              ? (streak > 1 ? t.streak : t.streakOne).replace('{n}', String(streak))
              : t.noStreak}
          </p>
        )}
        <DailyChallenge />
        <ReviewSession />
      </div>
      {mode ? (
        <section aria-labelledby="game-title" className="flex min-h-dvh flex-col gap-5 lg:min-h-0">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="game-title"
              ref={revealOnMount}
              tabIndex={-1}
              className="scroll-mt-6 font-display text-xl font-bold lg:scroll-mt-40"
            >
              {TITLES[mode]}
            </h2>
            <Button variant="outline" className="shrink-0" onClick={() => show(null)}>
              {t.back}
            </Button>
          </div>
          {error && <p role="alert">{t.error}</p>}
          {!error && !questions && <Skeleton className="h-48 w-full" />}
          {questions && questions.length === 0 && <p>{t.empty}</p>}
          {questions && questions.length > 0 && mode === 'true-false' && (
            <TrueFalseGame
              key={round}
              questions={questions as TrueFalseQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
          {questions && questions.length > 0 && mode === 'time-attack' && (
            <TimeAttackGame
              key={round}
              questions={questions as TrueFalseQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
          {questions && questions.length > 0 && mode === 'missing-word' && (
            <MissingWordGame
              key={round}
              questions={questions as MissingWordQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
          {questions && questions.length > 0 && mode === 'listen' && (
            <ListenGame
              key={round}
              questions={questions as MissingWordQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
          {questions && questions.length > 0 && mode === 'stress' && (
            <StressGame
              key={round}
              questions={questions as StressQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
          {questions && questions.length > 0 && mode === 'say-it' && (
            <SayItGame
              key={round}
              questions={questions as MissingWordQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
          {questions && questions.length > 0 && mode === 'match' && (
            <MatchGame
              key={round}
              questions={questions as MatchQuestion[]}
              onReplay={replay}
              onFinish={finish}
              xp={xp}
            />
          )}
        </section>
      ) : (
        <section aria-labelledby="list-title" className="flex flex-col gap-1">
          <h2
            id="list-title"
            className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase"
          >
            {t.grid}
          </h2>
          <ul>
            {GAMES.map(({ mode: game, key }) => (
              <li key={game} className={rowClass}>
                <GameRow game={game} name={t.modes[key]} hint={t.hints[key]} />
                <Button
                  ref={game === left ? focusOnMount : undefined}
                  variant="outline"
                  className="w-21 shrink-0 px-0 text-sm"
                  aria-label={t.playLabel.replace('{name}', t.modes[key])}
                  onClick={() => show(game)}
                >
                  {t.play}
                </Button>
              </li>
            ))}
            {SOON.map((game) => (
              <li key={game} className={rowClass}>
                <GameRow game={game} name={t.upcoming[game].name} hint={t.upcoming[game].hint} />
                <p className="w-21 shrink-0 text-center text-[13px] text-text-muted">
                  {t.upcoming.badge}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
