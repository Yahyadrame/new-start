'use client';

import type { MissingWordQuestion } from '@newstart/shared';
import fr from '../../shared/i18n/fr.json';
import { ChoicesTranslation } from './translation';
import { GameEnd, reviewedFrom } from './game-end';
import type { GameOutcome } from './games-api';
import { QuizRoundView } from './quiz-round-view';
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
  const {
    index,
    question,
    picked,
    answered,
    score,
    streak,
    results,
    startedAt,
    missed,
    choose,
    next,
  } = useQuizRound<string, MissingWordQuestion>(questions, onFinish);
  if (!question) {
    return (
      <GameEnd
        reviewed={reviewedFrom(
          questions.map((q) => [q.expressionId, q.answer]),
          missed,
        )}
        startedAt={startedAt}
        score={score}
        total={questions.length}
        xp={xp}
        onReplay={onReplay}
      />
    );
  }

  return (
    <QuizRoundView
      index={index}
      total={questions.length}
      hint={t.missingWord.hint}
      prompt={
        <p className="rounded-2xl border border-line p-5 font-display text-xl font-bold">
          {question.sentence}
        </p>
      }
      reveal={<ChoicesTranslation question={question} />}
      question={question}
      picked={picked}
      answered={answered}
      streak={streak}
      results={results}
      onChoose={choose}
      onNext={next}
    />
  );
}
