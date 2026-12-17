import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const push = vi.fn();
const router = { replace, push };
let pathname = '/admin';
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => pathname }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
const { AdminShell } = await import('./admin-shell');

const t = fr.adminShell;
const meReturns = (role: string | null, ok = true) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => ({ role }) }));

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  pathname = '/admin';
  ensureSession.mockResolvedValue({ accessToken: 'tok', user: { id: 'u1' } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  document.documentElement.removeAttribute('data-theme');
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
    expect(screen.getByRole('link', { name: t.nav.announcements })).toBeTruthy();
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

  it('ouvre le tiroir sur mobile et le ferme après un choix', async () => {
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    fireEvent.click(await screen.findByRole('button', { name: t.openMenu }));
    const drawer = await screen.findByRole('dialog');
    fireEvent.click(within(drawer).getByRole('link', { name: t.nav.statuses }));
    await waitFor(() => expect(drawer.getAttribute('data-state')).toBe('closed'));
  });

  it('réduit le menu, garde les noms des entrées et retient le choix', async () => {
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    fireEvent.click(await screen.findByRole('button', { name: t.collapseMenu }));
    expect(screen.getByRole('button', { name: t.expandMenu })).toBeTruthy();
    expect(screen.getByRole('link', { name: t.nav.statuses })).toBeTruthy();
    expect(localStorage.getItem('ns-admin-menu')).toBe('mini');
  });

  it('retrouve le menu réduit et le rouvre avec Ctrl+B', async () => {
    localStorage.setItem('ns-admin-menu', 'mini');
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    await screen.findByRole('button', { name: t.expandMenu });
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(screen.getByRole('button', { name: t.collapseMenu })).toBeTruthy();
    expect(localStorage.getItem('ns-admin-menu')).toBe('full');
  });

  it('bascule entre thème clair et sombre', async () => {
    meReturns('ADMIN');
    document.documentElement.setAttribute('data-theme', 'light');
    render(<AdminShell>x</AdminShell>);
    fireEvent.click(await screen.findByRole('button', { name: t.theme }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: t.theme }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('porte le titre de la page et le nombre de statuts à relire', async () => {
    pathname = '/admin/statuses';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({
        ok: true,
        json: async () => (url === '/api/me' ? { role: 'ADMIN' } : { counts: { DRAFT: 12 } }),
      })),
    );
    render(<AdminShell>x</AdminShell>);
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(t.nav.statuses);
    expect(await screen.findByText('12')).toBeTruthy();
  });

  it('ouvre la recherche rapide avec Ctrl K et mène à la page choisie', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    Element.prototype.scrollIntoView = vi.fn();
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    await screen.findByText('x');
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByText(t.actions.newAnnouncement));
    expect(push).toHaveBeenCalledWith('/admin/announcements');
  });

  it('ouvre la recherche avec « Créer »', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    meReturns('ADMIN');
    render(<AdminShell>x</AdminShell>);
    fireEvent.click(await screen.findByRole('button', { name: t.create }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('demande le code à un admin réglé qui ne l’a pas encore donné', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ role: 'ADMIN', enabled: true, verified: false }),
      }),
    );
    render(<AdminShell>contenu</AdminShell>);
    expect(await screen.findByLabelText(t.security.codeLabel)).toBeTruthy();
    expect(screen.queryByText('contenu')).toBeNull();
  });
});
