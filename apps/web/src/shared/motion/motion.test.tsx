import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION, motionDuration, prefersReducedMotion, useReducedMotion } from './motion';

function stubMedia(matches: boolean) {
  const add = vi.fn();
  const remove = vi.fn();
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: add,
    removeEventListener: remove,
  }));
  return { add, remove };
}

describe('motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it("garde les durées en millisecondes dans l'ordre", () => {
    expect(MOTION.fast).toBeLessThan(MOTION.base);
    expect(MOTION.base).toBeLessThan(MOTION.scene);
  });

  it("lit la préférence de l'appareil", () => {
    stubMedia(true);
    expect(prefersReducedMotion()).toBe(true);
    stubMedia(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('met la durée à zéro en mouvement réduit', () => {
    stubMedia(true);
    expect(motionDuration(250)).toBe(0);
    stubMedia(false);
    expect(motionDuration(250)).toBe(250);
  });

  it('le hook suit la préférence et se désabonne', () => {
    const { add, remove } = stubMedia(true);
    const { result, unmount } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
    expect(add).toHaveBeenCalledWith('change', expect.any(Function));
    unmount();
    expect(remove).toHaveBeenCalled();
  });

  it("vaut faux quand matchMedia n'existe pas", () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(prefersReducedMotion()).toBe(false);
  });
});
