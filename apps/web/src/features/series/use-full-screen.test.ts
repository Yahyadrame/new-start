// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFullScreen } from './use-full-screen';

afterEach(cleanup);

describe('useFullScreen', () => {
  it('demande le plein écran du navigateur et suit sa sortie', () => {
    const request = vi.fn(() => Promise.resolve());
    Object.assign(document.documentElement, { requestFullscreen: request });
    const { result } = renderHook(() => useFullScreen());
    act(() => result.current[1]());
    expect(request).toHaveBeenCalled();
    expect(result.current[0]).toBe(true);
    act(() => void document.dispatchEvent(new Event('fullscreenchange')));
    expect(result.current[0]).toBe(false);
  });
});
