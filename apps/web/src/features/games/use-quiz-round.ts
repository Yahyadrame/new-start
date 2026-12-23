import { useState } from 'react';
import type { GameOutcome } from './games-api';

/** Ce qu'il faut d'une question pour la corriger : son expression et sa bonne réponse. */
interface Gradable<A> {
  expressionId: number;
  answer: A;
}

/** Une question à la fois : choix, correction, score et expressions ratées ; `onFinish` part à la dernière. */
export function useQuizRound<A, Q extends Gradable<A>>(
  questions: Q[],
  onFinish: (outcome: GameOutcome) => void,
) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<A | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [startedAt] = useState(Date.now);
  const question = questions.at(index);

  const choose = (value: A) => {
    if (!question || picked !== null) return;
    setPicked(value);
    setResults((r) => [...r, value === question.answer]);
    if (value === question.answer) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
      setMissed((m) => [...m, question.expressionId]);
    }
  };
  const next = () => {
    if (index + 1 === questions.length) onFinish({ correct: score, missedIds: missed });
    setPicked(null);
    setIndex((i) => i + 1);
  };
  return {
    index,
    question,
    picked,
    answered: picked !== null,
    score,
    streak,
    missed,
    results,
    startedAt,
    choose,
    next,
  };
}
