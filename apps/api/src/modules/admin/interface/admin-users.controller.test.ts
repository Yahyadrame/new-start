import { describe, expect, it, vi } from 'vitest';
import type { AdminUsersService } from '../application/admin-users.js';
import { AdminUsersController } from './admin-users.controller.js';

describe('AdminUsersController', () => {
  it('transmet la recherche validée et refuse le reste', () => {
    const list = vi.fn();
    const controller = new AdminUsersController({ list } as unknown as AdminUsersService);
    controller.list({ q: 'awa@example.test' });
    expect(list).toHaveBeenCalledWith({ q: 'awa@example.test' });
    expect(() => controller.list({ cursor: 'x' })).toThrow();
  });

  it('rend le profil d’un compte', async () => {
    const profile = vi.fn().mockResolvedValue({ id: 'u1' });
    const controller = new AdminUsersController({ profile } as unknown as AdminUsersService);
    expect(await controller.profile('0197c5a0-0000-7000-8000-000000000001')).toEqual({ id: 'u1' });
  });
});
