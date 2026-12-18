'use client';

import { Button } from '@newstart/ui';
import { type ReactNode, useEffect, useState } from 'react';
import { TalkingCharacter } from '../../shared/character/talking-character';
import fr from '../../shared/i18n/fr.json';
import { playEndSound } from './end-sound';

const t = fr.games.end;

const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Écran de fin d'une partie, commun à tous les jeux : fanfare, statistiques, bouton pour rejouer. */
export function GameEnd({
  score,
  total,
  xp,
  onReplay,
  replayLabel = t.replay,
  title = t.title,
  startedAt,
  children,
}: Readonly<{
  score: number;
  total: number;
  /** L'XP gagné, une fois connu. */
  xp: number | null;
  onReplay: () => void;
  replayLabel?: string;
  title?: string;
  /** Début de la partie (`Date.now()`), pour afficher sa durée. */
  startedAt?: number;
  /** Lignes propres au jeu. */
  children?: ReactNode;
}>) {
  const [duration] = useState(() => (startedAt === undefined ? null : Date.now() - startedAt));
  useEffect(() => playEndSound(), []);
  // Kiki fête à partir de 60 % de réussite, et reste fier de l'essai sinon (maquette).
  const good = total > 0 && score / total >= 0.6;

  const stats = [
    xp !== null && { label: t.xpLabel, value: t.xp.replace('{n}', String(xp)) },
    total > 0 && {
      label: t.accuracy,
      value: t.percent.replace('{n}', String(Math.round((score / total) * 100))),
    },
    duration !== null && { label: t.time, value: clock(duration) },
  ].filter((stat) => stat !== false);

  return (
    <section className="flex flex-col items-center gap-4 text-center" aria-live="polite">
      <TalkingCharacter mood={good ? 'cheer' : 'proud'} className="end-pop w-36" />
      <p lang="en" className="font-display text-xl font-bold">
        {good ? fr.games.reaction.great : fr.games.reaction.goodTry}
      </p>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <p>{t.score.replace('{score}', String(score)).replace('{total}', String(total))}</p>
      {children}
      <dl className="flex w-full justify-center gap-3">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="end-pop flex-1 rounded-2xl border border-line px-2 py-3"
            style={{ animationDelay: `${(i + 1) * 150}ms` }}
          >
            <dt className="text-[13px] text-text-muted">{stat.label}</dt>
            <dd className="font-display text-xl font-bold">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <Button className="min-h-11 w-full" onClick={onReplay}>
        {replayLabel}
      </Button>
    </section>
  );
}
