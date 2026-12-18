'use client';

import { Button } from '@newstart/ui';
import { Check, RotateCcw } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { TalkingCharacter } from '../../shared/character/talking-character';
import fr from '../../shared/i18n/fr.json';
import { playEndSound } from './end-sound';

const t = fr.games.end;

const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Ce qui a été revu pendant la partie : une ligne par expression, avec sa réussite. */
export const reviewedFrom = (
  items: readonly (readonly [id: number, label: string])[],
  missed: readonly number[],
) => items.map(([id, label]) => ({ label, ok: !missed.includes(id) }));

/** Écran de fin d'une partie, commun à tous les jeux : fanfare, statistiques, bouton pour rejouer. */
export function GameEnd({
  score,
  total,
  xp,
  onReplay,
  replayLabel = t.replay,
  title = t.title,
  startedAt,
  reviewed,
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
  reviewed?: ReturnType<typeof reviewedFrom>;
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
      {!!reviewed?.length && (
        <div className="w-full text-left">
          <h3 className="text-[13px] font-semibold text-text-muted">{t.reviewed}</h3>
          <ul className="flex flex-col">
            {reviewed.map(({ label, ok }, i) => (
              <li key={i} className="flex items-center gap-2 border-b border-line py-2">
                {ok ? (
                  <Check aria-hidden="true" className="size-4 shrink-0" />
                ) : (
                  <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
                )}
                <span lang="en" className="flex-1 wrap-break-word">
                  {label}
                </span>
                <span className="text-[13px] text-text-muted">{ok ? t.right : t.again}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Button className="min-h-11 w-full" onClick={onReplay}>
        {replayLabel}
      </Button>
    </section>
  );
}
