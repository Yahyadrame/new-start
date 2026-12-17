import { afterEach, describe, expect, it, vi } from 'vitest';

describe('addTicker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("partage une seule boucle et la coupe quand plus personne n'écoute", async () => {
    const queue: FrameRequestCallback[] = [];
    const raf = vi.fn((cb: FrameRequestCallback) => queue.push(cb));
    vi.stubGlobal('requestAnimationFrame', raf);
    const { addTicker } = await import('./ticker');
    const a = vi.fn();
    const b = vi.fn();
    const stopA = addTicker(a);
    const stopB = addTicker(b);
    expect(raf).toHaveBeenCalledTimes(1);
    queue.shift()?.(1000);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    expect(a.mock.calls[0]?.[1]).toBeLessThanOrEqual(0.05);
    stopA();
    queue.shift()?.(1016);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(2);
    stopB();
    queue.shift()?.(1032);
    expect(queue).toHaveLength(0);
  });
});
