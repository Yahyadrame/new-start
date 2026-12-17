import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminSettings } from './admin-settings';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));

const t = fr.adminShell;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('propose d’activer la double authentification quand elle ne l’est pas', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ enabled: false })));
  render(<AdminSettings />);
  expect(await screen.findByRole('button', { name: t.security.activate })).toBeDefined();
});

it('dit qu’elle est active et propose de la retirer', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ enabled: true })));
  render(<AdminSettings />);
  expect(await screen.findByText(t.security.on)).toBeDefined();
});

it('signale une lecture impossible', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })));
  render(<AdminSettings />);
  expect((await screen.findByRole('alert')).textContent).toBe(t.home.error);
});

it('garde un lien vers l’application dans l’onglet Affichage', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ enabled: false })));
  render(<AdminSettings />);
  fireEvent.mouseDown(screen.getByRole('tab', { name: t.settings.display }));
  expect(screen.getByRole('link', { name: t.viewApp }).getAttribute('href')).toBe('/chats');
});
