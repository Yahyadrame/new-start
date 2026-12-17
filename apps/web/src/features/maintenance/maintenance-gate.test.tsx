import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { MaintenanceGate } from './maintenance-gate';

let path = '/chats';
const replace = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => path, useRouter: () => ({ replace }) }));
const ensureSession = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession: () => ensureSession() }));

const answer = (enabled: boolean) => vi.fn().mockResolvedValue(Response.json({ enabled }));
const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

beforeEach(() => {
  replace.mockClear();
  ensureSession.mockReset().mockResolvedValue(null);
  vi.useFakeTimers();
  path = '/chats';
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("laisse l'appli ouverte hors maintenance", async () => {
  vi.stubGlobal('fetch', answer(false));
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  expect(screen.getByText('contenu')).toBeTruthy();
});

it("montre la page de pause quand l'API l'annonce", async () => {
  vi.stubGlobal('fetch', answer(true));
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  expect(screen.queryByText('contenu')).toBeNull();
  expect(screen.getByText(fr.maintenance.title[0] as string)).toBeTruthy();
  expect(screen.getByText(fr.maintenance.hint)).toBeTruthy();
  expect(screen.getByAltText(fr.maintenance.logoAlt)).toBeTruthy();
  expect(screen.getByText(fr.maintenance.coach)).toBeTruthy();
});

it.each(['/admin/settings', '/', '/login', '/signup'])(
  'laisse %s ouvert pendant la maintenance',
  async (open) => {
    path = open;
    vi.stubGlobal('fetch', answer(true));
    render(<MaintenanceGate>contenu</MaintenanceGate>);
    await settle();
    expect(screen.getByText('contenu')).toBeTruthy();
  },
);

it('laisse passer quand la réponse est illisible', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('réseau')));
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  expect(screen.getByText('contenu')).toBeTruthy();
});

it('relit l’état toutes les 30 s et lève la page quand la pause se termine', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ enabled: true }))
    .mockResolvedValue(Response.json({ enabled: false }));
  vi.stubGlobal('fetch', fetchMock);
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  expect(screen.queryByText('contenu')).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  expect(screen.getByText('contenu')).toBeTruthy();
});

it('propose de se connecter depuis la page de maintenance', async () => {
  vi.stubGlobal('fetch', answer(true));
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  const link = screen.getByRole('link', { name: fr.maintenance.login });
  expect(link.getAttribute('href')).toBe('/login');
});

it('envoie un administrateur connecté vers la console', async () => {
  ensureSession.mockResolvedValue({ accessToken: 'jeton' });
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(Response.json(url === '/api/me' ? { role: 'ADMIN' } : { enabled: true })),
    ),
  );
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  await settle();
  expect(replace).toHaveBeenCalledWith('/admin');
});

it('laisse un élève connecté sur la page de maintenance', async () => {
  ensureSession.mockResolvedValue({ accessToken: 'jeton' });
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(Response.json(url === '/api/me' ? { role: 'USER' } : { enabled: true })),
    ),
  );
  render(<MaintenanceGate>contenu</MaintenanceGate>);
  await settle();
  await settle();
  expect(replace).not.toHaveBeenCalled();
  expect(screen.queryByText('contenu')).toBeNull();
});
