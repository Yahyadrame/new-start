'use client';

import {
  nextQuestion,
  QUIZ_LENGTH,
  quizLevel,
  type QuizAnswer,
  type QuizLevel,
  type QuizQuestion,
} from '@newstart/shared';
import { Button } from '@newstart/ui';
import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Coach, Progress } from '../../shared/flow';
import fr from '../../shared/i18n/fr.json';
import { playPick, playVerdict, speak } from '../../shared/sound/sound';
import { SoundToggle } from '../../shared/sound/sound-toggle';

const t = fr.quiz;
const tile =
  'min-h-14 rounded-2xl border-2 border-b-4 px-4 py-3 text-[16px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text disabled:cursor-default';
const look = (on: boolean) => (on ? 'border-accent bg-surface-2' : 'border-line bg-surface-1');

/** La liste des voix arrive en retard sur certains appareils : vide, on suppose l'anglais présent. */
function canListen() {
  if (!window.speechSynthesis) return false;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  return voices.length === 0 || voices.some((v) => v.lang.startsWith('en'));
}

/** Indices des mots, mélangés, jamais dans le bon ordre. */
function shuffle(length: number) {
  const order = Array.from({ length }, (_, i) => i).sort(() => Math.random() - 0.5);
  if (order.every((v, i) => v === i)) order.push(...order.splice(0, 1));
  return order;
}

function start(answers: QuizAnswer[]) {
  const question = nextQuestion(answers, canListen());
  return {
    answers,
    question,
    bag: question?.kind === 'order' ? shuffle(question.words.length) : [],
  };
}

const solution = (q: QuizQuestion) =>
  q.kind === 'order'
    ? q.words.join(' ')
    : q.kind === 'image'
      ? t.images[q.answer as keyof typeof t.images]
      : q.answer;

/** Les 8 questions rapides du quiz de niveau (NS-417). */
export function Quiz({ onDone }: { onDone: (level: QuizLevel) => void }) {
  const [quiz, setQuiz] = useState<ReturnType<typeof start>>();
  const [choice, setChoice] = useState<string>();
  const [placed, setPlaced] = useState<number[]>([]);
  const [correct, setCorrect] = useState<boolean>();
  // Tirage au sort après le montage : le serveur et le navigateur afficheraient deux questions.
  useEffect(() => setQuiz(start([])), []);
  const question = quiz?.question;
  if (!quiz || !question) return null;
  const checked = correct !== undefined;
  const words = question.kind === 'order' ? question.words : [];
  const given = question.kind === 'order' ? placed.map((i) => words[i]).join(' ') : choice;

  const check = () => {
    const right = given === (question.kind === 'order' ? words.join(' ') : question.answer);
    setCorrect(right);
    playVerdict(right);
  };

  const next = () => {
    const answers = [
      ...quiz.answers,
      { id: question.id, level: question.level, correct: correct === true },
    ];
    const after = start(answers);
    if (!after.question) return onDone(quizLevel(answers));
    setQuiz(after);
    setChoice(undefined);
    setPlaced([]);
    setCorrect(undefined);
  };

  const chip = (i: number, pick: () => void) => (
    <button
      key={i}
      type="button"
      data-choice
      lang="en"
      disabled={checked}
      onClick={pick}
      className={`${tile} ${look(false)}`}
    >
      {words[i]}
    </button>
  );

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex items-center gap-4">
        <Progress
          label={t.progress
            .replace('{n}', String(quiz.answers.length + 1))
            .replace('{total}', String(QUIZ_LENGTH))}
          percent={((quiz.answers.length + (checked ? 1 : 0)) / QUIZ_LENGTH) * 100}
        />
        <SoundToggle />
      </div>
      <Coach title={t.titles[question.kind]} />

      {question.kind === 'image' && (
        <button
          type="button"
          lang="en"
          onClick={() => playPick(question.word)}
          className="flex min-h-11 items-center gap-2 self-center font-display text-3xl font-bold"
        >
          <Volume2 aria-hidden="true" />
          {question.word}
        </button>
      )}
      {question.kind === 'listen' && (
        <Button type="button" variant="outline" size="lg" onClick={() => speak(question.say)}>
          <Volume2 aria-hidden="true" />
          {t.listen}
        </Button>
      )}
      {question.kind === 'gap' && (
        <p lang="en" className="text-center text-2xl font-semibold">
          {question.sentence.replace('___', choice ?? '___')}
        </p>
      )}

      {question.kind === 'order' ? (
        <>
          <p className="text-center text-lg">{question.hint}</p>
          <div
            role="group"
            aria-label={t.answerLabel}
            className="flex min-h-16 flex-wrap gap-2 border-b-2 border-line pb-2"
          >
            {placed.map((i) => chip(i, () => setPlaced(placed.filter((x) => x !== i))))}
          </div>
          <div role="group" aria-label={t.wordsLabel} className="flex flex-wrap gap-2">
            {quiz.bag
              .filter((i) => !placed.includes(i))
              .map((i) =>
                chip(i, () => {
                  setPlaced([...placed, i]);
                  playPick(words[i] ?? '');
                }),
              )}
          </div>
        </>
      ) : (
        <div className={question.kind === 'image' ? 'grid grid-cols-3 gap-2.5' : 'grid gap-2.5'}>
          {question.choices.map((c) => (
            <button
              key={c}
              type="button"
              data-choice
              aria-pressed={choice === c}
              disabled={checked}
              onClick={() => {
                setChoice(c);
                if (question.kind === 'gap') playPick(c);
              }}
              className={`${tile} ${look(choice === c)}`}
            >
              {question.kind === 'image' ? (
                <img
                  src={`/quiz/${c}.svg`}
                  alt={t.images[c as keyof typeof t.images]}
                  className="mx-auto size-16"
                />
              ) : (
                <span lang={question.kind === 'gap' ? 'en' : undefined}>{c}</span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-col gap-3">
        <p
          role="status"
          className={`rounded-2xl border-2 px-4 py-3 font-semibold empty:hidden ${correct ? 'border-accent' : 'border-danger'} ${checked ? '' : 'hidden'}`}
        >
          {checked && (correct ? t.right : `${t.wrong} ${solution(question)}`)}
        </p>
        <Button size="lg" disabled={!given} onClick={checked ? next : check}>
          {checked ? t.next : t.check}
        </Button>
      </div>
    </div>
  );
}
