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
});
