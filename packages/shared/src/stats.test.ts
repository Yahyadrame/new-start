import { describe, expect, it } from 'vitest';
import { adminStatsQuery } from './stats.js';

describe('adminStatsQuery', () => {
  it('prend 30 jours par défaut et lit la valeur de l’adresse', () => {
    expect(adminStatsQuery.parse({})).toEqual({ days: 30 });
    expect(adminStatsQuery.parse({ days: '14' })).toEqual({ days: 14 });
  });

  it.each(['0', '366', '1.5', 'x'])('refuse %s', (days) => {
    expect(adminStatsQuery.safeParse({ days }).success).toBe(false);
  });
});
