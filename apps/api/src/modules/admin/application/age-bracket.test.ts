import { describe, expect, it } from 'vitest';
import { ageBracket } from './age-bracket.js';

const now = new Date('2026-12-17T00:00:00Z');

describe('ageBracket', () => {
  it.each([
    [2010, '18-'],
    [2008, '18-'],
    [2007, '19-25'],
    [2001, '19-25'],
    [2000, '26-35'],
    [1991, '26-35'],
    [1990, '36+'],
    [null, 'unknown'],
  ] as const)('%s → %s', (year, bracket) => expect(ageBracket(year, now)).toBe(bracket));
});
