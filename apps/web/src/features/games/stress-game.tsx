'use client';

import type { StressQuestion } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { useEffect } from 'react';
import fr from '../../shared/i18n/fr.json';
import { speak, speechVoice, stopSpeaking } from '../../shared/sound/sound';
import { Translation } from './translation';
import { GameEnd, reviewedFrom } from './game-end';
import type { GameOutcome } from './games-api';
import { QuizRoundView } from './quiz-round-view';
import { useQuizRound } from './use-quiz-round';

const t = fr.games;

/** Le bon temps : un mot coupé en syllabes, on touche celle qu'on accentue. */
export function StressGame({
  questions,
  onReplay,
  onFinish,
  xp,
}: Readonly<{
  questions: StressQuestion[];
  onReplay: () => void;
  /** Appelé une fois, à la dernière question. */
  onFinish: (outcome: GameOutcome) => void;
  /** L'XP gagné, une fois connu. */
  xp: number | null;
}>) {
  // Les rangs sont ceux des mots, pas des expressions : rien à envoyer à la révision.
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
  } = useQuizRound<string, StressQuestion>(questions, ({ correct }) =>
    onFinish({ correct, missedIds: [] }),
  );
  useEffect(() => stopSpeaking, []);
  if (!question) {
    return (
      <GameEnd
        reviewed={reviewedFrom(
          questions.map((q) => [q.expressionId, q.word]),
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
      hint={t.stress.hint}
      prompt={
        <div className="flex flex-wrap items-center gap-3">
          <p className="rounded-2xl border border-line px-5 py-3 font-display text-2xl font-bold">
            {question.word}
          </p>
          {speechVoice() !== undefined && (
            <Button
              className="min-h-11"
              variant="outline"
              onClick={() => speak(question.word, { rate: 0.8 })}
              aria-label={t.stress.listen.replace('{word}', question.word)}
            >
              {t.stress.play}
            </Button>
          )}
        </div>
      }
      reveal={
        <>
          <p className="rounded-2xl border border-line p-4 font-display text-lg font-bold">
            {question.choices.map((c) => (c === question.answer ? c.toUpperCase() : c)).join(' · ')}
          </p>
          {question.translation !== undefined && (
            <Translation items={[[question.word, question.translation]]} />
          )}
        </>
      }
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
