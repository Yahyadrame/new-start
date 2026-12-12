import { describe, expect, it, vi } from 'vitest';
import { normalizeSubject, setRole } from './promote.js';

describe('normalizeSubject', () => {
  it('met un e-mail en minuscules et garde un numéro tel quel', () => {
    expect(normalizeSubject('  Awa@Example.TEST ')).toBe('awa@example.test');
    expect(normalizeSubject(' +221771234567 ')).toBe('+221771234567');
  });
});

describe('setRole', () => {
  const make = (identity: { userId: string } | null) => {
    const update = vi.fn().mockResolvedValue({});
    const findFirst = vi.fn().mockResolvedValue(identity);
    return { update, findFirst, db: { authIdentity: { findFirst }, user: { update } } };
  };

  it('promeut le compte trouvé par son e-mail', async () => {
    const { db, findFirst, update } = make({ userId: 'u1' });
    expect(await setRole(db, 'Awa@Example.test', 'ADMIN')).toBe(true);
    expect(findFirst).toHaveBeenCalledWith({
      where: { subject: 'awa@example.test' },
      select: { userId: true },
    });
    expect(update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { role: 'ADMIN' } });
  });

  it('rend faux sans rien modifier quand aucun compte ne correspond', async () => {
    const { db, update } = make(null);
    expect(await setRole(db, 'inconnu@example.test', 'ADMIN')).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });
});
