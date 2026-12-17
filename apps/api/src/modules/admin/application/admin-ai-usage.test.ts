import { describe, expect, it, vi } from 'vitest';
import {
  AdminAiUsageService,
  type AdminAiUsageConfig,
  type AdminAiUsageStore,
  type AiUsageRow,
} from './admin-ai-usage.js';

const NOW = new Date('2026-12-17T10:00:00Z');
const row = (day: string, over: Partial<AiUsageRow> = {}): AiUsageRow => ({
  day: new Date(day),
  kind: 'llm',
  provider: 'groq',
  calls: 10,
  failures: 1,
  fallbacks: 2,
  inputTokens: 1_000_000,
  outputTokens: 500_000,
  ...over,
});
const make = (rows: AiUsageRow[], config: Partial<AdminAiUsageConfig> = {}) => {
  const store = { since: vi.fn().mockResolvedValue(rows) } satisfies AdminAiUsageStore;
  return {
    store,
    service: new AdminAiUsageService(store, {
      prices: {},
      currency: 'USD',
      monthlyCap: null,
      ...config,
    }),
  };
};

describe('AdminAiUsageService', () => {
  it('rend un jour par jour de la période, même sans appel, et lit depuis le premier', async () => {
    const { service, store } = make([row('2026-12-16')]);
    const usage = await service.usage(3, NOW);
    expect(usage.days.map((d) => d.day)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17']);
    expect(usage.days[1]?.calls).toBe(10);
    expect(usage.days[0]?.calls).toBe(0);
    expect(store.since).toHaveBeenCalledWith(new Date('2026-12-15'));
  });

  it('additionne par fournisseur et en tout, le plus actif d’abord', async () => {
    const { service } = make([
      row('2026-12-16'),
      row('2026-12-17', { calls: 5 }),
      row('2026-12-17', { kind: 'stt', provider: 'groq-stt', calls: 1, failures: 0 }),
    ]);
    const usage = await service.usage(2, NOW);
    expect(usage.providers.map((p) => [p.kind, p.calls])).toEqual([
      ['llm', 15],
      ['stt', 1],
    ]);
    expect(usage.totals).toMatchObject({ calls: 16, failures: 2, fallbacks: 6 });
  });

  it('ignore une ligne hors de la période', async () => {
    const { service } = make([row('2026-01-01')]);
    const usage = await service.usage(2, NOW);
    expect(usage.days.every((d) => d.calls === 0)).toBe(true);
  });

  it('sans tarif, ne donne aucun coût', async () => {
    const { service } = make([row('2026-12-17')], { monthlyCap: 2000 });
    const usage = await service.usage(1, NOW);
    expect(usage.cost).toBeNull();
    expect(usage.providers[0]?.cost).toBeNull();
    expect(usage.monthlyCap).toBe(2000);
  });

  it('calcule le coût avec les tokens et les appels, seulement pour les fournisseurs tarifés', async () => {
    const { service } = make(
      [row('2026-12-17'), row('2026-12-17', { kind: 'tts', provider: 'gem', calls: 4 })],
      {
        currency: 'EUR',
        prices: {
          groq: { llm: { inputPerMillion: 0.2, outputPerMillion: 0.4 } },
          gem: { tts: { perCall: 0.01 } },
        },
      },
    );
    const usage = await service.usage(1, NOW);
    const llm = usage.providers.find((p) => p.kind === 'llm');
    expect(llm?.cost).toBeCloseTo(0.2 + 0.2);
    expect(usage.providers.find((p) => p.kind === 'tts')?.cost).toBeCloseTo(0.04);
    expect(usage.cost).toBeCloseTo(0.44);
    expect(usage.currency).toBe('EUR');
  });
});
