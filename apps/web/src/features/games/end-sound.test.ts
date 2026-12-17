import { afterEach, describe, expect, it, vi } from 'vitest';

describe('playEndSound', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('ne fait rien sans Web Audio', async () => {
    const { playEndSound } = await import('./end-sound');
    expect(() => playEndSound()).not.toThrow();
  });

  it('joue quatre notes et réveille le contexte suspendu', async () => {
    const start = vi.fn();
    const resume = vi.fn();
    const node = {
      connect: (next: unknown) => next,
      frequency: { value: 0 },
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      start,
      stop: vi.fn(),
    };
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'suspended';
        currentTime = 0;
        destination = {};
        resume = resume;
        createOscillator = () => node;
        createGain = () => node;
      },
    );
    const { playEndSound } = await import('./end-sound');
    playEndSound();
    expect(resume).toHaveBeenCalled();
    expect(start).toHaveBeenCalledTimes(4);
  });

  it('reste muette quand le son est coupé', async () => {
    const start = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => '1', setItem: vi.fn() });
    vi.stubGlobal(
      'AudioContext',
      class {
        createOscillator = () => ({ start });
      },
    );
    const { playEndSound } = await import('./end-sound');
    playEndSound();
    expect(start).not.toHaveBeenCalled();
  });
});
