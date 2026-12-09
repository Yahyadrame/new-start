import { describe, expect, it } from 'vitest';
import { DailyCounter } from './daily-counter.js';

describe('DailyCounter', () => {
  it('compte par personne et repart à zéro le lendemain', () => {
    let day = '2026-01-01';
    const counter = new DailyCounter(2, () => new Date(`${day}T12:00:00Z`));
    expect([counter.take('a'), counter.take('a'), counter.take('a')]).toEqual([true, true, false]);
    expect(counter.take('b')).toBe(true);
    day = '2026-01-02';
    expect(counter.take('a')).toBe(true);
  });
});
