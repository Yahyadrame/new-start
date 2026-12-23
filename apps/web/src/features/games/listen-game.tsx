'use client';

import type { MissingWordQuestion } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { useEffect } from 'react';
import fr from '../../shared/i18n/fr.json';
import { speak, speechVoice, stopSpeaking } from '../../shared/sound/sound';
import { ChoicesTranslation } from './translation';
import { GameEnd, reviewedFrom } from './game-end';
import type { GameOutcome } from './games-api';
import { QuizRoundView } from './quiz-round-view';
import { useQuizRound } from './use-quiz-round';

const t = fr.games;

/** Écoute et choisis : on entend la phrase d'exemple, on choisit l'expression entendue. */
export function ListenGame({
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
  // Une phrase qui parle encore ne doit pas déborder sur l'écran de fin ou un autre jeu.
  useEffect(() => stopSpeaking, []);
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
  const full = question.sentence.replace('___', question.answer);
  const canSpeak = speechVoice() !== undefined;

  return (
    <QuizRoundView
      index={index}
      total={questions.length}
      hint={t.listen.hint}
      prompt={
        canSpeak ? (
          <div className="flex flex-wrap gap-3">
            <Button className="min-h-11" onClick={() => speak(full)}>
              {t.listen.play}
            </Button>
            <Button
              className="min-h-11"
              variant="outline"
              onClick={() => speak(full, { rate: 0.6 })}
            >
              {t.listen.slow}
            </Button>
          </div>
        ) : (
          <p role="alert">{t.listen.unsupported}</p>
        )
      }
      reveal={
        <>
          <p className="rounded-2xl border border-line p-4">{full}</p>
          <ChoicesTranslation question={question} />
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
