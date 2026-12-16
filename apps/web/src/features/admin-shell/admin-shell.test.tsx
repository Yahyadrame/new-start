import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const router = { replace };
let pathname = '/admin';
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => pathname }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
const { AdminShell } = await import('./admin-shell');

const t = fr.adminShell;
const meReturns = (role: string | null, ok = true) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => ({ role }) }));

beforeEach(() => {
  pathname = '/admin';
  ensureSession.mockResolvedValue({ accessToken: 'tok', user: { id: 'u1' } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('AdminShell', () => {
  it('montre la navigation et la page à un administrateur', async () => {
    meReturns('ADMIN');
    render(<AdminShell>contenu</AdminShell>);
    expect(await screen.findByText('contenu')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: t.navLabel })).toBeTruthy();
    expect(screen.getByRole('link', { name: t.viewApp }).getAttribute('href')).toBe('/chats');
    expect(screen.getByRole('link', { name: t.nav.home }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(screen.getByRole('link', { name: t.nav.statuses }).getAttribute('aria-current')).toBe(
      null,
    );
  });

  it("marque l'entrée courante sur une sous-page", async () => {
    pathname = '/admin/statuses';
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    const link = await screen.findByRole('link', { name: t.nav.statuses });
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('écrit « Réservé à l’équipe » à un compte non administrateur', async () => {
    meReturns('USER');
    render(<AdminShell>contenu</AdminShell>);
    expect((await screen.findByRole('alert')).textContent).toBe(t.denied);
    expect(screen.queryByText('contenu')).toBeNull();
  });

  it("refuse l'accès si le compte ne se charge pas", async () => {
    meReturns(null, false);
    render(<AdminShell>contenu</AdminShell>);
    expect((await screen.findByRole('alert')).textContent).toBe(t.denied);
  });

  it("refuse l'accès si le réseau échoue", async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('réseau')));
    render(<AdminShell>contenu</AdminShell>);
    expect((await screen.findByRole('alert')).textContent).toBe(t.denied);
  });

  it("renvoie à l'accueil sans session", async () => {
    ensureSession.mockResolvedValue(null);
    render(<AdminShell>contenu</AdminShell>);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
  });

  it('ouvre et ferme le menu sur mobile', async () => {
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    const toggle = await screen.findByRole('button', { name: t.openMenu });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: t.closeMenu }).getAttribute('aria-expanded')).toBe(
      'true',
    );
    fireEvent.click(screen.getByRole('link', { name: t.nav.statuses }));
    expect(screen.getByRole('button', { name: t.openMenu })).toBeTruthy();
  });
});
