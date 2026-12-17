import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminsPanel, LimitsPanel } from './settings-lists';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));

const t = fr.adminShell.settings;
const limits = {
  messagesPerDay: 60,
  voiceEnabled: true,
  voicePerDay: 30,
  photosPerDay: 10,
  transcriptionsPerDay: 100,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('affiche les limites du serveur', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(limits)));
  render(<LimitsPanel />);
  expect(await screen.findByText('60')).toBeDefined();
  expect(screen.getByText('30')).toBeDefined();
});

it('dit que les vocaux sont coupés', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ ...limits, voiceEnabled: false })));
  render(<LimitsPanel />);
  expect(await screen.findByText(t.voiceOff)).toBeDefined();
});

it('signale une lecture impossible des limites', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })));
  render(<LimitsPanel />);
  expect((await screen.findByRole('alert')).textContent).toBe(fr.adminShell.home.error);
});

it('liste les administrateurs avec leur double authentification', async () => {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(
      Response.json([
        { id: 'a', firstName: 'Awa', contact: 'a•••@mail.com', twoFactorEnabled: true },
        { id: 'b', firstName: 'Bo', contact: null, twoFactorEnabled: false },
      ]),
    ),
  );
  render(<AdminsPanel />);
  expect(await screen.findByText(`a•••@mail.com · ${t.twoFactorOn}`)).toBeDefined();
  expect(screen.getByText(`${t.noContact} · ${t.twoFactorOff}`)).toBeDefined();
});

it('dit quand il n’y a aucun administrateur', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json([])));
  render(<AdminsPanel />);
  expect(await screen.findByText(t.adminsEmpty)).toBeDefined();
});
