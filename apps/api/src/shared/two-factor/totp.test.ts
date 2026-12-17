import { describe, expect, it } from 'vitest';
import { base32, codeAt, fromBase32, matchStep, newSecret, stepOf } from './totp.js';

// Vecteur de la RFC 6238 : secret « 12345678901234567890 », à 59 s le code à 8 chiffres est 94287082.
const secret = base32(Buffer.from('12345678901234567890'));

describe('totp', () => {
  it('suit le vecteur de la RFC 6238', () => {
    expect(codeAt(secret, stepOf(new Date(59_000)))).toBe('287082');
    expect(codeAt(secret, stepOf(new Date(1_111_111_109_000)))).toBe('081804');
  });

  it('écrit et relit la base 32', () => {
    expect(secret).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(fromBase32(secret).toString()).toBe('12345678901234567890');
    const random = newSecret();
    expect(random).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32(fromBase32(random))).toBe(random);
  });

  it('accepte le pas courant et ses voisins, rien d’autre', () => {
    const now = new Date(59_000);
    const step = stepOf(now);
    expect(matchStep(secret, '287082', now)).toBe(step);
    expect(matchStep(secret, codeAt(secret, step - 1), now)).toBe(step - 1);
    expect(matchStep(secret, codeAt(secret, step + 1), now)).toBe(step + 1);
    expect(matchStep(secret, codeAt(secret, step + 2), now)).toBeNull();
  });

  it('refuse un code mal formé', () => {
    expect(matchStep(secret, '28708', new Date(59_000))).toBeNull();
    expect(matchStep(secret, 'abcdef', new Date(59_000))).toBeNull();
  });
});
