import { describe, expect, it, vi } from 'vitest';
import { FakeLlm, FakeStt, FakeTts, FakeVision } from './fake.js';
import { reliableLlm, reliableStt, reliableTts, reliableVision, UsageCap } from './fallback.js';
import { ProviderError } from './providers/http.js';
import type { LlmProvider, LlmRequest } from './types.js';

const retry = { sleep: async () => {}, delayMs: 10 };
const request: Omit<LlmRequest, 'json'> = {
  system: 's',
  messages: [{ role: 'user', content: 'hi' }],
};

function scripted(text: string): LlmProvider {
  return { name: 'scripted', complete: async () => ({ text }) };
}

describe('UsageCap', () => {
  it('refuse au-delà du plafond et repart à zéro le mois suivant', () => {
    let now = new Date('2026-11-30T10:00:00Z');
    const cap = new UsageCap(2, () => now);
    expect([cap.take(), cap.take(), cap.take()]).toEqual([true, true, false]);
    now = new Date('2026-12-01T00:00:00Z');
    expect(cap.take()).toBe(true);
  });

  it('un plafond de 0 refuse tout', () => {
    expect(new UsageCap(0).take()).toBe(false);
  });
});

describe('reliableLlm', () => {
  const failing = (status: number): LlmProvider => ({
    name: 'primary',
    complete: vi.fn(async () => {
      throw new ProviderError('p', status, '');
    }),
  });

  it('utilise le fournisseur tant que le plafond n’est pas atteint', async () => {
    const llm = reliableLlm(scripted('vrai'), new FakeLlm(), { cap: new UsageCap(1), retry });
    expect((await llm.complete(request)).text).toBe('vrai');
    expect(llm.name).toBe('scripted');
  });

  it('bascule sur le factice quand le plafond est atteint', async () => {
    const onFallback = vi.fn();
    const llm = reliableLlm(scripted('vrai'), new FakeLlm(), {
      cap: new UsageCap(0),
      onFallback,
    });
    expect((await llm.complete(request)).text).toBe('Got it: hi');
    expect(onFallback).toHaveBeenCalledWith('cap', 'scripted');
  });

  it('bascule sur le factice quand le quota reste épuisé après les essais', async () => {
    const primary = failing(429);
    const onFallback = vi.fn();
    const llm = reliableLlm(primary, new FakeLlm(), { cap: new UsageCap(5), retry, onFallback });
    expect((await llm.complete(request)).text).toBe('Got it: hi');
    expect(primary.complete).toHaveBeenCalledTimes(3);
    expect(onFallback).toHaveBeenCalledWith('error', 'primary', {
      error: 'ProviderError',
      status: 429,
      attempts: 3,
    });
  });

  it('laisse remonter une erreur définitive (clé refusée)', async () => {
    const onFallback = vi.fn();
    const llm = reliableLlm(failing(401), new FakeLlm(), {
      cap: new UsageCap(5),
      retry,
      onFallback,
    });
    await expect(llm.complete(request)).rejects.toThrow('HTTP 401');
    // L'échec est signalé avec son type et son code, sans le message du fournisseur.
    expect(onFallback).toHaveBeenCalledWith('error', 'primary', {
      error: 'ProviderError',
      status: 401,
      attempts: 1,
    });
  });
});

describe('reliableStt et reliableTts', () => {
  const audio = new Uint8Array(4);

  it('STT : bascule sur le factice quand le plafond est atteint', async () => {
    const primary = { name: 'stt', transcribe: vi.fn() };
    const stt = reliableStt(primary, new FakeStt(), { cap: new UsageCap(0) });
    expect((await stt.transcribe({ audio, mimeType: 'audio/webm' })).text).toBe('audio of 4 bytes');
    expect(primary.transcribe).not.toHaveBeenCalled();
  });

  it('STT : réussit avec le fournisseur', async () => {
    const primary = { name: 'stt', transcribe: vi.fn(async () => ({ text: 'hello' })) };
    const stt = reliableStt(primary, new FakeStt(), { cap: new UsageCap(1), retry });
    expect((await stt.transcribe({ audio, mimeType: 'audio/webm' })).text).toBe('hello');
  });

  it('TTS : réessaie le 400 de Gemini puis réussit', async () => {
    const wav = { audio, mimeType: 'audio/wav' };
    const primary = {
      name: 'tts',
      synthesize: vi
        .fn()
        .mockRejectedValueOnce(new ProviderError('gemini', 400, 'texte'))
        .mockResolvedValue(wav),
    };
    const tts = reliableTts(primary, new FakeTts(), { cap: new UsageCap(1), retry });
    await expect(tts.synthesize({ text: 'hi' })).resolves.toEqual(wav);
    expect(primary.synthesize).toHaveBeenCalledTimes(2);
  });

  it('TTS : bascule sur le factice quand le plafond est atteint', async () => {
    const primary = { name: 'tts', synthesize: vi.fn() };
    const tts = reliableTts(primary, new FakeTts(), { cap: new UsageCap(0) });
    expect((await tts.synthesize({ text: 'hi' })).mimeType).toBe('audio/fake');
  });
});

describe('reliableVision', () => {
  const image = { image: new Uint8Array([1]), mimeType: 'image/jpeg' };
  const unread = { description: '', inappropriate: false, fake: true };

  it('bascule sur le factice au quota épuisé, sans second essai', async () => {
    const describePhoto = vi.fn(async () => {
      throw new ProviderError('p', 429, '');
    });
    const vision = reliableVision({ name: 'primary', describe: describePhoto }, new FakeVision(), {
      cap: new UsageCap(5),
      retry,
    });
    expect(await vision.describe(image)).toEqual(unread);
    expect(describePhoto).toHaveBeenCalledTimes(1);
    expect(vision.name).toBe('primary');
  });

  it('n’appelle pas le fournisseur quand le plafond est atteint', async () => {
    const describePhoto = vi.fn();
    const vision = reliableVision({ name: 'primary', describe: describePhoto }, new FakeVision(), {
      cap: new UsageCap(0),
    });
    expect(await vision.describe(image)).toEqual(unread);
    expect(describePhoto).not.toHaveBeenCalled();
  });
});

describe('onCall : l’usage de chaque appel', () => {
  const usage = { inputTokens: 12, outputTokens: 34 };
  const withUsage: LlmProvider = {
    name: 'p',
    complete: async () => ({ text: 'ok', usage }),
  };

  it('compte un appel réussi avec ses tokens, sans aucun contenu', async () => {
    const onCall = vi.fn();
    await reliableLlm(withUsage, new FakeLlm(), { cap: new UsageCap(5), retry, onCall }).complete(
      request,
    );
    expect(onCall).toHaveBeenCalledWith({
      kind: 'llm',
      provider: 'p',
      outcome: 'ok',
      inputTokens: 12,
      outputTokens: 34,
    });
    expect(JSON.stringify(onCall.mock.calls)).not.toContain('hi');
  });

  it('compte un échec, puis le repli quand le plafond est atteint', async () => {
    const onCall = vi.fn();
    const broken: LlmProvider = {
      name: 'p',
      complete: async () => {
        throw new ProviderError('p', 400, '');
      },
    };
    await expect(
      reliableLlm(broken, new FakeLlm(), { cap: new UsageCap(1), retry, onCall }).complete(request),
    ).rejects.toThrow();
    expect(onCall).toHaveBeenLastCalledWith({ kind: 'llm', provider: 'p', outcome: 'error' });
    const capped = reliableLlm(withUsage, new FakeLlm(), { cap: new UsageCap(0), retry, onCall });
    await capped.complete(request);
    expect(onCall).toHaveBeenLastCalledWith({ kind: 'llm', provider: 'p', outcome: 'fallback' });
  });

  it('marque chaque brique de son type', async () => {
    const onCall = vi.fn();
    const guard = { cap: new UsageCap(9), retry, onCall };
    const stt = { name: 's', transcribe: async () => ({ text: 'x' }) };
    const tts = { name: 't', synthesize: async () => ({ audio: new Uint8Array(), mimeType: 'a' }) };
    const vision = { name: 'v', describe: async () => ({ text: 'x' }) };
    await reliableStt(stt, new FakeStt(), guard).transcribe({
      audio: new Uint8Array(),
      mimeType: 'audio/webm',
    });
    await reliableTts(tts as never, new FakeTts(), guard).synthesize({ text: 'a', voice: 'v' });
    await reliableVision(vision as never, new FakeVision(), guard).describe({
      image: new Uint8Array(),
      mimeType: 'image/png',
    } as never);
    expect(onCall.mock.calls.map(([e]) => e.kind)).toEqual(['stt', 'tts', 'vision']);
  });
});
