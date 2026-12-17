import { describe, expect, it } from 'vitest';
import { aiPrices, aiUsageQuery } from './admin-ai-usage.js';

describe('aiPrices', () => {
  it('accepte des tarifs par fournisseur et par type d’appel', () => {
    expect(
      aiPrices.safeParse({ groq: { llm: { inputPerMillion: 0.1, outputPerMillion: 0.2 } } })
        .success,
    ).toBe(true);
    expect(aiPrices.safeParse({ g: { tts: { perCall: 0 } } }).success).toBe(true);
  });
  it('refuse un type inconnu et un prix négatif', () => {
    expect(aiPrices.safeParse({ g: { music: { perCall: 1 } } }).success).toBe(false);
    expect(aiPrices.safeParse({ g: { llm: { perCall: -1 } } }).success).toBe(false);
  });
});

describe('aiUsageQuery', () => {
  it('prend 30 jours par défaut et borne à 90', () => {
    expect(aiUsageQuery.parse({}).days).toBe(30);
    expect(aiUsageQuery.safeParse({ days: '91' }).success).toBe(false);
    expect(aiUsageQuery.parse({ days: '7' }).days).toBe(7);
  });
});
