import { afterEach, describe, expect, it, vi } from 'vitest';
import { markLocal, readLocal } from './episode-local';

const empty = { started: false, canFinish: false };

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('episode-local', () => {
  it('rend deux false sans rien d’enregistré', () => {
    expect(readLocal('s1e01')).toEqual(empty);
  });

  it('relit chaque marque sans effacer l’autre', () => {
    markLocal('s1e01', 'started');
    markLocal('s1e01', 'canFinish');
    expect(readLocal('s1e01')).toEqual({ started: true, canFinish: true });
    expect(readLocal('s1e02')).toEqual(empty);
  });

  it('ignore une valeur abîmée', () => {
    for (const raw of ['{', 'null']) {
      localStorage.setItem('ns-series-s1e01', raw);
      expect(readLocal('s1e01')).toEqual(empty);
    }
  });

  it('ne lève pas quand le stockage est refusé', () => {
    const refuse = () => {
      throw new Error('refusé');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    expect(() => markLocal('s1e01', 'started')).not.toThrow();
    expect(readLocal('s1e01')).toEqual(empty);
  });
});
