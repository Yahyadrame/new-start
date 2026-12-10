'use client';

import type { MissingWordQuestion } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { useEffect } from 'react';
import fr from '../../shared/i18n/fr.json';
import { GameEnd } from './game-end';
import type { GameOutcome } from './games-api';
import { useQuizRound } from './use-quiz-round';

const t = fr.games;
const synth = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);

/** Dit la phrase en anglais avec la voix du navigateur (gratuite, déjà utilisée par la série). */
function say(text: string, rate: number) {
  const voice = synth();
  if (!voice) return;
  voice.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  voice.speak(utterance);
}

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
  const { index, question, picked, answered, score, choose, next } = useQuizRound<
    string,
    MissingWordQuestion
  >(questions, onFinish);
  // Une phrase qui parle encore ne doit pas déborder sur l'écran de fin ou un autre jeu.
  useEffect(() => () => synth()?.cancel(), []);
  if (!question) {
    return <GameEnd score={score} total={questions.length} xp={xp} onReplay={onReplay} />;
  }
  const full = question.sentence.replace('___', question.answer);
  const canSpeak = synth() !== undefined;

  return (
    <section className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">
        {t.progress.replace('{n}', String(index + 1)).replace('{total}', String(questions.length))}
      </p>
      <p>{t.listen.hint}</p>
      {canSpeak ? (
        <div className="flex flex-wrap gap-3">
          <Button className="min-h-11" onClick={() => say(full, 0.9)}>
            {t.listen.play}
          </Button>
          <Button className="min-h-11" variant="outline" onClick={() => say(full, 0.6)}>
            {t.listen.slow}
          </Button>
        </div>
      ) : (
        <p role="alert">{t.listen.unsupported}</p>
      )}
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
          <p className="rounded-2xl border border-line p-4">{full}</p>
          <Button onClick={next}>{index + 1 === questions.length ? t.finish : t.next}</Button>
        </div>
      )}
    </section>
  );
}
