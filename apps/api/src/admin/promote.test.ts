import { describe, expect, it, vi } from 'vitest';
import { normalizeSubject, resetTwoFactor, runCli, setRole } from './promote.js';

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
    const adminTotp = { deleteMany: vi.fn().mockResolvedValue({}) };
    return {
      update,
      findFirst,
      adminTotp,
      db: { authIdentity: { findFirst }, user: { update }, adminTotp },
    };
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

describe('runCli', () => {
  const make = (identity: { userId: string } | null) => {
    const update = vi.fn().mockResolvedValue({});
    const deleteMany = vi.fn().mockResolvedValue({});
    const db = {
      authIdentity: { findFirst: vi.fn().mockResolvedValue(identity) },
      user: { update },
      adminTotp: { deleteMany },
    };
    return { db, update, deleteMany, log: vi.fn() };
  };

  it('donne le rôle admin par défaut et rend 0', async () => {
    const { db, update, log } = make({ userId: 'u1' });
    expect(await runCli(['awa@example.test'], db, log)).toBe(0);
    expect(update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { role: 'ADMIN' } });
    expect(log).toHaveBeenCalledWith('Rôle admin donné à ce compte.');
  });

  it('retire le rôle avec « user »', async () => {
    const { db, update } = make({ userId: 'u1' });
    expect(await runCli(['awa@example.test', 'user'], db, vi.fn())).toBe(0);
    expect(update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { role: 'USER' } });
  });

  it('rend 1 quand aucun compte ne correspond', async () => {
    const { db, update, log } = make(null);
    expect(await runCli(['inconnu@example.test'], db, log)).toBe(1);
    expect(update).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith('Aucun compte avec cet identifiant.');
  });

  it('explique l’usage sans identifiant ou avec un rôle inconnu', async () => {
    const { db, update, log } = make({ userId: 'u1' });
    expect(await runCli([], db, log)).toBe(1);
    expect(await runCli(['awa@example.test', 'chef'], db, log)).toBe(1);
    expect(update).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Usage'));
  });
});

describe('resetTwoFactor', () => {
  it('efface la double authentification du compte trouvé', async () => {
    const adminTotp = { deleteMany: vi.fn().mockResolvedValue({}) };
    const db = {
      authIdentity: { findFirst: vi.fn().mockResolvedValue({ userId: 'u1' }) },
      user: { update: vi.fn() },
      adminTotp,
    };
    expect(await resetTwoFactor(db, ' Awa@Example.test ')).toBe(true);
    expect(adminTotp.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1' } });
    expect(await runCli(['awa@example.test', 'reset-2fa'], db, vi.fn())).toBe(0);
  });

  it('rend faux sans rien effacer quand aucun compte ne correspond', async () => {
    const adminTotp = { deleteMany: vi.fn() };
    const db = {
      authIdentity: { findFirst: vi.fn().mockResolvedValue(null) },
      user: { update: vi.fn() },
      adminTotp,
    };
    expect(await resetTwoFactor(db, 'x@example.test')).toBe(false);
    expect(await runCli(['x@example.test', 'reset-2fa'], db, vi.fn())).toBe(1);
    expect(adminTotp.deleteMany).not.toHaveBeenCalled();
  });
});
