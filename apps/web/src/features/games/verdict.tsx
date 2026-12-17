'use client';

import { useEffect, type ReactNode } from 'react';
import fr from '../../shared/i18n/fr.json';
import { playVerdict } from '../../shared/sound/sound';

const t = fr.games.reaction;

/** Le petit mot de Kiki : « Nice! », « Almost! » ou la série de bonnes réponses à partir de 3. */
export function reactionFor(correct: boolean, streak: number): string {
  if (!correct) return t.almost;
  return streak >= 3 ? t.streak.replace('{n}', String(streak)) : t.nice;
}

/** Verdict d'une réponse : texte, mot de Kiki, petit mouvement et son (muet si le son est coupé). */
export function Verdict({
  correct,
  streak,
  children,
}: Readonly<{ correct: boolean; streak: number; children: ReactNode }>) {
  useEffect(() => playVerdict(correct), [correct]);
  return (
    <div className={correct ? 'verdict-pop' : 'verdict-shake'}>
      <p className="font-semibold">{children}</p>
      <p className="text-sm text-text-muted" lang="en">
        {reactionFor(correct, streak)}
      </p>
    </div>
  );
}
