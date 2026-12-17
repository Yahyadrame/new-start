import { describe, expect, it, vi } from 'vitest';
import { AdminUsersService, type AdminUsersStore, type UserRow } from './admin-users.js';

const row = (id: string, identities: UserRow['identities'] = []): UserRow => ({
  id,
  level: 'A2',
  lastActiveDay: new Date('2026-12-16T00:00:00Z'),
  createdAt: new Date('2026-12-01T08:00:00Z'),
  identities,
});

const make = (rows: UserRow[]) => {
  const store = {
    list: vi.fn().mockResolvedValue(rows),
    find: vi.fn().mockResolvedValue(rows),
    count: vi.fn().mockResolvedValue(99),
  } satisfies AdminUsersStore;
  return { store, service: new AdminUsersService(store) };
};

describe('AdminUsersService', () => {
  it('masque l’identifiant et ne rend aucun autre identifiant', async () => {
    const { service } = make([
      row('u1', [
        { provider: 'google', subject: '123' },
        { provider: 'phone', subject: '+221771234567' },
        { provider: 'email', subject: 'awa@example.test' },
      ]),
    ]);
    const page = await service.list({});
    expect(page.items[0]).toEqual({
      id: 'u1',
      contact: 'a•••@example.test',
      level: 'A2',
      lastActiveDay: '2026-12-16',
      createdAt: '2026-12-01T08:00:00.000Z',
    });
    expect(JSON.stringify(page)).not.toContain('awa@example.test');
    expect(page.total).toBe(99);
  });

  it('rend null sans identifiant ni jour d’activité', async () => {
    const { service } = make([{ ...row('u1'), lastActiveDay: null }]);
    expect((await service.list({})).items[0]).toMatchObject({ contact: null, lastActiveDay: null });
  });

  it('donne le curseur quand il reste des comptes, pas sinon', async () => {
    const many = Array.from({ length: 31 }, (_, i) => row(`u${i}`));
    const { service, store } = make(many);
    const page = await service.list({ cursor: 'c0' });
    expect(page.items).toHaveLength(30);
    expect(page.nextCursor).toBe('u29');
    expect(store.list).toHaveBeenCalledWith(30, 'c0');
    expect((await make([row('u1')]).service.list({})).nextCursor).toBeNull();
  });

  it('cherche un identifiant exact : e-mail en minuscules, numéro sans espaces', async () => {
    const { service, store } = make([row('u1')]);
    expect((await service.list({ q: 'Awa@Example.test' })).total).toBe(1);
    await service.list({ q: '+221 77 123 45 67' });
    expect(store.find.mock.calls).toEqual([['awa@example.test'], ['+221771234567']]);
    expect(store.list).not.toHaveBeenCalled();
  });
});
