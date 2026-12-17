import { describe, expect, it, vi } from 'vitest';
import { AiUsageRecorder } from './ai-usage.js';

const NOW = new Date('2026-12-17T23:59:00Z');
const make = (upsert = vi.fn().mockResolvedValue({})) => ({
  upsert,
  recorder: new AiUsageRecorder({ aiUsage: { upsert } } as never, () => NOW),
});

describe('AiUsageRecorder', () => {
  it('ajoute un appel réussi et ses tokens au total du jour', () => {
    const { recorder, upsert } = make();
    recorder.record({
      kind: 'llm',
      provider: 'groq',
      outcome: 'ok',
      inputTokens: 10,
      outputTokens: 5,
    });
    const arg = upsert.mock.calls[0]?.[0];
    const day = new Date('2026-12-17');
    expect(arg.where).toEqual({ day_kind_provider: { day, kind: 'llm', provider: 'groq' } });
    expect(arg.create).toEqual({
      day,
      kind: 'llm',
      provider: 'groq',
      calls: 1,
      failures: 0,
      fallbacks: 0,
      inputTokens: 10,
      outputTokens: 5,
    });
    expect(arg.update).toEqual({
      calls: { increment: 1 },
      failures: { increment: 0 },
      fallbacks: { increment: 0 },
      inputTokens: { increment: 10 },
      outputTokens: { increment: 5 },
    });
  });

  it('compte un échec et un repli à part', () => {
    const { recorder, upsert } = make();
    recorder.record({ kind: 'stt', provider: 'groq', outcome: 'error' });
    recorder.record({ kind: 'stt', provider: 'groq', outcome: 'fallback' });
    expect(upsert.mock.calls[0]?.[0].create).toMatchObject({ calls: 0, failures: 1, fallbacks: 0 });
    expect(upsert.mock.calls[1]?.[0].create).toMatchObject({ calls: 0, failures: 0, fallbacks: 1 });
  });

  it('n’écrit aucun identifiant de personne ni contenu', () => {
    const { recorder, upsert } = make();
    recorder.record({ kind: 'llm', provider: 'groq', outcome: 'ok' });
    expect(Object.keys(upsert.mock.calls[0]?.[0].create).sort()).toEqual([
      'calls',
      'day',
      'failures',
      'fallbacks',
      'inputTokens',
      'kind',
      'outputTokens',
      'provider',
    ]);
  });

  it('ne fait pas échouer l’appel quand l’écriture échoue', async () => {
    const { recorder, upsert } = make(vi.fn().mockRejectedValue(new Error('base')));
    expect(() => recorder.record({ kind: 'tts', provider: 'g', outcome: 'ok' })).not.toThrow();
    await Promise.resolve();
    expect(upsert).toHaveBeenCalled();
  });
});
