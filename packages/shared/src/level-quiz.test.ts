import { describe, expect, it } from 'vitest';
import {
  nextQuestion,
  QUIZ_LENGTH,
  QUIZ_LEVELS,
  QUIZ_QUESTIONS,
  quizLevel,
  type QuizAnswer,
  type QuizLevel,
} from './level-quiz.js';

function run(correct: boolean, canListen = true) {
  const answers: QuizAnswer[] = [];
  const kinds: string[] = [];
  for (let q = nextQuestion(answers, canListen); q; q = nextQuestion(answers, canListen)) {
    kinds.push(q.kind);
    answers.push({ id: q.id, level: q.level, correct });
  }
  return { answers, kinds };
}

const answer = (level: QuizLevel, correct: boolean): QuizAnswer => ({ id: level, level, correct });

describe('nextQuestion', () => {
  it('commence en A2', () => {
    expect(nextQuestion([], true)?.level).toBe('A2');
  });
  it('monte après une bonne réponse, jusqu’à C1', () => {
    expect(
      run(true)
        .answers.map((a) => a.level)
        .slice(0, 5),
    ).toEqual(['A2', 'B1', 'B2', 'C1', 'C1']);
  });
  it('descend après une mauvaise réponse, sans passer sous A1', () => {
    expect(
      run(false)
        .answers.map((a) => a.level)
        .slice(0, 3),
    ).toEqual(['A2', 'A1', 'A1']);
  });
  it('pose 8 questions sans doublon, même sans voix anglaise', () => {
    for (const correct of [true, false]) {
      const { answers, kinds } = run(correct, false);
      expect(new Set(answers.map((a) => a.id)).size).toBe(QUIZ_LENGTH);
      expect(kinds).not.toContain('listen');
    }
  });
  it('tire au hasard dans le niveau', () => {
    expect(nextQuestion([], true, () => 0)?.id).not.toBe(nextQuestion([], true, () => 0.99)?.id);
  });
});

describe('quizLevel', () => {
  it('garde le niveau le plus haut réussi deux fois', () => {
    const answers = [
      answer('A2', true),
      answer('A2', true),
      answer('B1', true),
      answer('B1', true),
      answer('B2', true),
      answer('B2', false),
    ];
    expect(quizLevel(answers)).toBe('B1');
  });
  it('donne A1 sans deux réussites', () => {
    expect(quizLevel([answer('A2', true), answer('B1', false)])).toBe('A1');
  });
});

describe('banque de questions', () => {
  it('a 8 questions par niveau, des identifiants uniques et une bonne réponse dans les choix', () => {
    for (const level of QUIZ_LEVELS)
      expect(QUIZ_QUESTIONS.filter((q) => q.level === level)).toHaveLength(8);
    expect(new Set(QUIZ_QUESTIONS.map((q) => q.id)).size).toBe(QUIZ_QUESTIONS.length);
    for (const q of QUIZ_QUESTIONS) {
      if (q.kind === 'order') expect(q.words.length).toBeGreaterThan(2);
      else expect(q.choices).toContain(q.answer);
      if (q.kind === 'gap') expect(q.sentence).toContain('___');
    }
  });
});
