'use client';

import type { MissingWordQuestion } from '@newstart/shared';
import { Button } from '@newstart/ui';
import { Mic, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import type { compareWords } from '../../shared/speech/compare-words';
import { SpokenResult } from '../../shared/speech/spoken-result';
import { useSpokenAttempt } from '../../shared/speech/use-spoken-attempt';
import { GameEnd, reviewedFrom } from './game-end';
import type { GameOutcome } from './games-api';
import { say } from './listen-game';
import { Translation } from './translation';

const t = fr.games.sayIt;
const speech = fr.series.repeat;
const MAX_TRIES = 2;
const synth = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);

const count = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** La phrase est comprise quand tous les mots de l'expression travaillée sont reconnus. */
export function isUnderstood(
  { sentence, answer }: Pick<MissingWordQuestion, 'sentence' | 'answer'>,
  words: ReturnType<typeof compareWords>,
) {
  const before = sentence.slice(0, sentence.indexOf('___'));
  // « (___ » : la ponctuation collée appartient au même mot que l'expression.
  const start = count(before) - (/\S$/.test(before) ? 1 : 0);
  return words.slice(start, start + count(answer)).every((w) => w.recognized);
}

/** Dis-le : dire la phrase au micro et voir si l'expression a été comprise (NS-311). */
export function SayItGame({
  questions,
  onReplay,
  onFinish,
  xp,
}: Readonly<{
  questions: MissingWordQuestion[];
  onReplay: () => void;
  /** Appelé une fois, à la dernière phrase. */
  onFinish: (outcome: GameOutcome) => void;
  /** L'XP gagné, une fois connu. */
  xp: number | null;
}>) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [startedAt] = useState(Date.now);
  const question = questions.at(index);
  useEffect(() => () => synth()?.cancel(), []);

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

  const next = (result: boolean | null) => {
    const correct = score + (result ? 1 : 0);
    const missedIds = result === false ? [...missed, question.expressionId] : missed;
    setScore(correct);
    setMissed(missedIds);
    if (index + 1 === questions.length) onFinish({ correct, missedIds });
    setIndex(index + 1);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-text-muted">
        {fr.series.player.position
          .replace('{n}', String(index + 1))
          .replace('{total}', String(questions.length))}
      </p>
      {/* `key` : la phrase suivante coupe le micro et oublie le résultat. */}
      <Phrase key={index} question={question} last={index + 1 === questions.length} onNext={next} />
    </div>
  );
}

function Phrase({
  question,
  last,
  onNext,
}: Readonly<{
  question: MissingWordQuestion;
  last: boolean;
  /** `null` : phrase pas essayée faute de micro ou de réseau, donc pas de carte à réviser. */
  onNext: (result: boolean | null) => void;
}>) {
  const full = question.sentence.replace('___', question.answer);
  const attempt = useSpokenAttempt({
    expected: full,
    texts: {
      consent: speech.consent,
      denied: speech.denied,
      empty: speech.empty,
      unavailable: t.unavailable,
    },
    onStart: () => synth()?.cancel(),
  });
  const { recording, busy, words, tries, error } = attempt;
  const understood = words ? isUnderstood(question, words) : null;
  const answerFr = question.choicesFr?.[question.choices.indexOf(question.answer)];
  const items: [string, string][] = [];
  if (question.sentenceFr) items.push([full, question.sentenceFr]);
  if (answerFr) items.push([question.answer, answerFr]);

  const leave = () => {
    if (understood !== null) return onNext(understood);
    onNext(error || !navigator.onLine ? null : false);
  };
  const idle = words ? speech.retry : speech.start;
  const Icon = recording ? Square : Mic;
  const done = !recording && (understood === true || tries >= MAX_TRIES);

  return (
    <div className="flex flex-col items-center gap-3 text-center wrap-break-word">
      <p className="text-[15px] text-text-muted">{t.hint}</p>
      <p lang="en" className="text-xl">
        {full}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {synth() && (
          // Pendant l'enregistrement, le micro capterait le modèle.
          <Button
            variant="outline"
            className="min-h-11"
            disabled={recording}
            onClick={() => say(full, 0.9)}
          >
            <Volume2 aria-hidden="true" className="size-4" />
            {fr.games.listen.play}
          </Button>
        )}
        {!done && (
          <Button
            aria-disabled={busy}
            className="min-h-11 aria-disabled:opacity-50"
            onClick={() => void attempt.onMic()}
          >
            <Icon aria-hidden="true" className="size-4" />
            {recording ? speech.stop : idle}
          </Button>
        )}
      </div>
      <div aria-live="polite" className="flex flex-col gap-2">
        {attempt.sending && <p className="text-text-muted">{speech.sending}</p>}
        {error && <p>{error}</p>}
        {attempt.timedOut && !busy && !recording && <p>{speech.tooLong}</p>}
        {words && (
          <>
            <SpokenResult words={words} />
            <p className="font-semibold">
              {understood ? t.understood : t.notUnderstood.replace('{answer}', question.answer)}
            </p>
            {items.length > 0 && <Translation items={items} />}
          </>
        )}
      </div>
      <Button variant="outline" className="min-h-11 w-full" disabled={busy} onClick={leave}>
        {words ? (last ? t.last : t.next) : t.skip}
      </Button>
      {attempt.consentDialog}
    </div>
  );
}
