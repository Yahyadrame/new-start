import { describe, expect, it } from 'vitest';
import { twoFactorCode } from './admin-security.js';

describe('twoFactorCode', () => {
  it('accepte six chiffres seulement', () => {
    expect(twoFactorCode.safeParse({ code: '012345' }).success).toBe(true);
    for (const code of ['12345', '1234567', 'abcdef', '12 345', '']) {
      expect(twoFactorCode.safeParse({ code }).success).toBe(false);
    }
  });
});
