import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminAiUsageStore } from './prisma-admin-ai-usage.store.js';

const base = {
  day: new Date('2026-12-17'),
  provider: 'groq',
  calls: 1,
  failures: 0,
  fallbacks: 0,
  inputTokens: 5,
  outputTokens: 6,
};

describe('PrismaAdminAiUsageStore', () => {
  it('lit les totaux depuis un jour, sans autre colonne que les compteurs', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { ...base, kind: 'llm' },
      { ...base, kind: 'inconnu' },
    ]);
    const store = new PrismaAdminAiUsageStore({
      aiUsage: { findMany },
    } as unknown as PrismaService);
    const from = new Date('2026-12-01');
    const rows = await store.since(from);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.kind).toBe('llm');
    const query = findMany.mock.calls[0]?.[0];
    expect(query.where).toEqual({ day: { gte: from } });
    expect(Object.keys(query.select).sort()).toEqual([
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
});
