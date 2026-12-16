import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetAppVisit, rememberAppVisit, shouldOpenAdmin } from './admin-home';

const session = { accessToken: 'tok', user: { id: 'u1' } };
const me = (role: string, ok = true) => {
  const fetch = vi.fn().mockResolvedValue({ ok, json: async () => ({ role }) });
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('arrivée dans la console', () => {
  it('envoie un administrateur à la console une seule fois', async () => {
    me('ADMIN');
    expect(await shouldOpenAdmin(session)).toBe(true);
    expect(await shouldOpenAdmin(session)).toBe(false);
  });

  it('laisse un élève dans l’appli, sans redemander son compte', async () => {
    const fetch = me('USER');
    expect(await shouldOpenAdmin(session)).toBe(false);
    expect(await shouldOpenAdmin(session)).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reste dans l’appli et réessaiera si le compte ne se charge pas', async () => {
    me('ADMIN', false);
    expect(await shouldOpenAdmin(session)).toBe(false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('réseau')));
    expect(await shouldOpenAdmin(session)).toBe(false);
    me('ADMIN');
    expect(await shouldOpenAdmin(session)).toBe(true);
  });

  it('revient à la console après une déconnexion', async () => {
    me('ADMIN');
    rememberAppVisit('u1');
    expect(await shouldOpenAdmin(session)).toBe(false);
    forgetAppVisit();
    expect(await shouldOpenAdmin(session)).toBe(true);
  });
});
