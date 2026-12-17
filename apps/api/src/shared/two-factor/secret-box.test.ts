import { describe, expect, it } from 'vitest';
import { open, seal } from './secret-box.js';

const key = 'k'.repeat(32);

describe('secret-box', () => {
  it('rend le secret d’origine, chiffré différemment à chaque fois', () => {
    const a = seal(key, 'JBSWY3DPEHPK3PXP');
    expect(a).not.toContain('JBSWY3DPEHPK3PXP');
    expect(seal(key, 'JBSWY3DPEHPK3PXP')).not.toBe(a);
    expect(open(key, a)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('refuse une mauvaise clé, un texte modifié ou un texte vide', () => {
    const sealed = seal(key, 'secret');
    expect(() => open('autre'.repeat(8), sealed)).toThrow();
    const [iv, tag, body] = sealed.split('.');
    expect(() => open(key, `${iv}.${tag}.${Buffer.from('x').toString('base64')}`)).toThrow();
    expect(body).toBeTruthy();
    expect(() => open(key, 'abc')).toThrow();
  });
});
