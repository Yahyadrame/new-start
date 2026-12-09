'use client';

import type { MissingWordQuestion } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import type { GameOutcome } from './games-api';

const t = fr.games;

/** Mot manquant : une phrase à trou, quatre expressions au choix, correction immédiate. */
export function MissingWordGame({
  questions,
  onReplay,
  onFinish,
  xp,
}: Readonly<{
  questions: MissingWordQuestion[];
  onReplay: () => void;
  /** Appelé une fois, à la dernière question. */
  onFinish: (outcome: GameOutcome) => void;
  /** L'XP gagné, une fois connu. */
  xp: number | null;
}>) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);

  const question = questions.at(index);
  if (!question) {
    return (
      <section className="flex flex-col gap-4" aria-live="polite">
        <h2 className="font-display text-2xl font-bold">{t.end.title}</h2>
        <p>
          {t.end.score
            .replace('{score}', String(score))
            .replace('{total}', String(questions.length))}
        </p>
        {xp !== null && <p>{t.end.xp.replace('{n}', String(xp))}</p>}
        <Button onClick={onReplay}>{t.end.replay}</Button>
      </section>
    );
  }

  const answered = picked !== null;
  const choose = (value: string) => {
    if (answered) return;
    setPicked(value);
    if (value === question.answer) setScore((s) => s + 1);
    else setMissed((m) => [...m, question.expressionId]);
  };
  const next = () => {
    if (index + 1 === questions.length) onFinish({ correct: score, missedIds: missed });
    setPicked(null);
    setIndex((i) => i + 1);
  };

  return (
    <section className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">
        {t.progress.replace('{n}', String(index + 1)).replace('{total}', String(questions.length))}
      </p>
      <p>{t.missingWord.hint}</p>
      <p className="rounded-2xl border border-line p-5 font-display text-xl font-bold">
        {question.sentence}
      </p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.choices.map((choice) => (
          <li key={choice}>
            <Button
              className="min-h-11 w-full"
              variant={answered && choice === question.answer ? 'primary' : 'outline'}
              disabled={answered}
              onClick={() => choose(choice)}
            >
              {choice}
            </Button>
          </li>
        ))}
      </ul>
      {answered && (
        <div className="flex flex-col gap-3" role="status">
          <p className="font-semibold">
            {picked === question.answer ? t.right : `${t.wrong} ${question.answer}.`}
          </p>
          <Button onClick={next}>{index + 1 === questions.length ? t.finish : t.next}</Button>
        </div>
      )}
    </section>
  );
}
