'use client';

import type { MissingWordQuestion } from '@newstart/shared';
import { Button } from '@newstart/ui';
import fr from '../../shared/i18n/fr.json';
import { GameEnd } from './game-end';
import type { GameOutcome } from './games-api';
import { useQuizRound } from './use-quiz-round';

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
  const { index, question, picked, answered, score, choose, next } = useQuizRound<
    string,
    MissingWordQuestion
  >(questions, onFinish);
  if (!question) {
    return <GameEnd score={score} total={questions.length} xp={xp} onReplay={onReplay} />;
  }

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
