import { describe, expect, it } from 'vitest';
import { surpriseInput } from './surprises.js';

const ok = { expression: 'No worries', meaningFr: 'Pas de souci', example: 'A.', exampleFr: 'B.' };

describe('surpriseInput', () => {
  it('coupe les espaces', () => {
    expect(surpriseInput.parse({ ...ok, expression: ' No worries ' })).toEqual(ok);
  });

  it('refuse un champ vide ou trop long', () => {
    expect(surpriseInput.safeParse({ ...ok, meaningFr: '   ' }).success).toBe(false);
    expect(surpriseInput.safeParse({ ...ok, expression: 'a'.repeat(81) }).success).toBe(false);
  });
});
