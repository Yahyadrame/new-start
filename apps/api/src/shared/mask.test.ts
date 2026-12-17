import { describe, expect, it } from 'vitest';
import { maskContact } from './mask.js';

describe('maskContact', () => {
  it('garde la première lettre et le domaine d’un e-mail', () => {
    expect(maskContact('email', 'awa.diop@gmail.com')).toBe('a•••@gmail.com');
  });

  it('garde l’indicatif et les deux derniers chiffres d’un numéro', () => {
    expect(maskContact('phone', '+221771234567')).toBe('+221•••••67');
  });

  it('ne montre rien d’un identifiant Google', () => {
    expect(maskContact('google', '10987654321')).toBe('Compte Google');
  });
});
