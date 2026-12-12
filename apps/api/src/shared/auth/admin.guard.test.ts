import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AdminGuard } from './admin.guard.js';

const ctx = (userId?: string) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ headers: {}, userId }) }) }) as ExecutionContext;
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
});
