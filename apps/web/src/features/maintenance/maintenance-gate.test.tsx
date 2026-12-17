import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { MaintenanceGate } from './maintenance-gate';

let path = '/chats';
vi.mock('next/navigation', () => ({ usePathname: () => path }));

const answer = (enabled: boolean) => vi.fn().mockResolvedValue(Response.json({ enabled }));
const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

beforeEach(() => {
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
