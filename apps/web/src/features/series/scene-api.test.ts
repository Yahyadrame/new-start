import { afterEach, describe, expect, it, vi } from 'vitest';
import { SceneError, sendScene } from './scene-api';

const request = {
  step: 'act' as const,
  turns: [
    { role: 'ai' as const, text: 'Hi!' },
    { role: 'user' as const, text: 'Hello' },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe('sendScene', () => {
  it('poste la scène avec le jeton et rend la réplique', async () => {
    const reply = { speaker: 'jade', reply: 'Nice!', fix: null };
    const fetch = vi.fn(async () => ({ ok: true, json: async () => reply }));
    vi.stubGlobal('fetch', fetch);
    expect(await sendScene('jeton', 's1e01', request)).toEqual(reply);
    expect(fetch).toHaveBeenCalledWith('/api/episodes/s1e01/scene', {
      method: 'POST',
      headers: { authorization: 'Bearer jeton', 'content-type': 'application/json' },
      body: JSON.stringify(request),
    });
  });

  it('lève une erreur avec le statut', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 429 })),
    );
    const error = await sendScene('jeton', 's1e01', request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SceneError);
    expect((error as SceneError).status).toBe(429);
  });
});
