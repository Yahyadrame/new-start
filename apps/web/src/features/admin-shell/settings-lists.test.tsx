import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminsPanel, LimitsPanel, MaintenancePanel } from './settings-lists';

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

it("lit l'état de la pause puis l'allume avec l'interrupteur", async () => {
  const calls: string[] = [];
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? 'GET'} ${url}`);
    return Promise.resolve(Response.json({ enabled: init?.method === 'PUT' }));
  });
  render(<MaintenancePanel />);
  const toggle = await screen.findByRole('switch', { name: t.maintenanceLabel });
  expect(screen.getByText(t.maintenanceOff)).toBeDefined();
  fireEvent.click(toggle);
  expect(await screen.findByText(t.maintenanceOn)).toBeDefined();
  expect(calls).toContain('PUT /api/admin/settings/maintenance');
});

it("garde l'ancien état et prévient quand l'enregistrement échoue", async () => {
  vi.stubGlobal('fetch', (_url: string, init?: RequestInit) =>
    Promise.resolve(
      init?.method === 'PUT'
        ? Response.json({ code: 'X' }, { status: 500 })
        : Response.json({ enabled: false }),
    ),
  );
  render(<MaintenancePanel />);
  fireEvent.click(await screen.findByRole('switch'));
  expect((await screen.findByRole('alert')).textContent).toBe(t.maintenanceSaveError);
  expect(screen.getByText(t.maintenanceOff)).toBeDefined();
});

it('signale une lecture impossible de la pause', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })));
  render(<MaintenancePanel />);
  expect((await screen.findByRole('alert')).textContent).toBe(fr.adminShell.home.error);
});
