import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AdminGuard, RequireTwoFactor, SkipTwoFactor } from './admin.guard.js';

const Plain = () => undefined;
const Open = () => undefined;
SkipTwoFactor()(Open);
const Personal = () => undefined;
RequireTwoFactor()(Personal);
const ctx = (userId?: string, host: object = Plain) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers: {}, userId }) }),
    getClass: () => host,
  }) as unknown as ExecutionContext;
const guard = (isAdmin: boolean) => {
  const lookup = { isAdmin: vi.fn().mockResolvedValue(isAdmin) };
  return { guard: new AdminGuard(lookup), lookup };
};

describe('AdminGuard', () => {
  it('laisse passer un administrateur', async () => {
    const { guard: g, lookup } = guard(true);
    await expect(g.canActivate(ctx('u1'))).resolves.toBe(true);
    expect(lookup.isAdmin).toHaveBeenCalledWith('u1');
  });

  it('refuse un compte qui n’est pas administrateur (403)', async () => {
    await expect(guard(false).guard.canActivate(ctx('u1'))).rejects.toMatchObject({
      status: 403,
      response: { code: 'FORBIDDEN' },
    });
  });

  it('refuse sans compte identifié, sans interroger la base', async () => {
    const { guard: g, lookup } = guard(true);
    await expect(g.canActivate(ctx())).rejects.toMatchObject({ status: 403 });
    expect(lookup.isAdmin).not.toHaveBeenCalled();
  });

  describe('double authentification', () => {
    const lookup = (cleared: boolean) => ({
      isAdmin: vi.fn().mockResolvedValue(true),
      twoFactorCleared: vi.fn().mockResolvedValue(cleared),
    });

    it('refuse un admin qui n’a pas passé le code (403 TWO_FACTOR_REQUIRED)', async () => {
      await expect(new AdminGuard(lookup(false)).canActivate(ctx('u1'))).rejects.toMatchObject({
        status: 403,
        response: { code: 'TWO_FACTOR_REQUIRED' },
      });
    });

    it('laisse passer un admin qui l’a passé', async () => {
      await expect(new AdminGuard(lookup(true)).canActivate(ctx('u1'))).resolves.toBe(true);
    });

    it('laisse les routes de réglage accessibles sans code', async () => {
      const l = lookup(false);
      await expect(new AdminGuard(l).canActivate(ctx('u1', Open))).resolves.toBe(true);
      expect(l.twoFactorCleared).not.toHaveBeenCalled();
    });

    it('exige une double authentification active pour les pages de données personnelles', async () => {
      const l = { ...lookup(true), twoFactorEnrolled: vi.fn().mockResolvedValue(false) };
      await expect(new AdminGuard(l).canActivate(ctx('u1', Personal))).rejects.toMatchObject({
        status: 403,
        response: { code: 'TWO_FACTOR_SETUP' },
      });
      await expect(new AdminGuard(l).canActivate(ctx('u1'))).resolves.toBe(true);
      l.twoFactorEnrolled.mockResolvedValue(true);
      await expect(new AdminGuard(l).canActivate(ctx('u1', Personal))).resolves.toBe(true);
    });
  });
});
