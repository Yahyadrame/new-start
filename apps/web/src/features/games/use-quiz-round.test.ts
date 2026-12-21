import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useQuizRound } from './use-quiz-round';

const qs = [
  { expressionId: 1, answer: 'a' },
  { expressionId: 2, answer: 'b' },
];

describe('useQuizRound', () => {
  it('compte les bonnes réponses, garde les ratées et finit à la dernière question', () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() => useQuizRound<string, (typeof qs)[number]>(qs, onFinish));
    act(() => result.current.choose('a'));
    act(() => result.current.choose('z')); // une seule réponse par question
    expect(result.current.score).toBe(1);
    act(() => result.current.next());
    act(() => result.current.choose('x'));
    act(() => result.current.next());
    expect(onFinish).toHaveBeenCalledWith({ correct: 1, missedIds: [2] });
    expect(result.current.question).toBeUndefined();
  });

  it("compte les bonnes réponses d'affilée et repart de zéro après une erreur", () => {
    const { result } = renderHook(() => useQuizRound<string, (typeof qs)[number]>(qs, vi.fn()));
    act(() => result.current.choose('a'));
    expect(result.current.streak).toBe(1);
    act(() => result.current.next());
    act(() => result.current.choose('x'));
    expect(result.current.streak).toBe(0);
    expect(result.current.results).toEqual([true, false]);
  });
});
