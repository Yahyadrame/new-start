import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./admin-charts', () => ({ AdminCharts: () => null }));
const { AdminKpis, toKpis } = await import('./admin-kpis');

const t = fr.adminShell.home;
const overview = { users: 1248, activeDay: 30, activeWeek: 0, activeMonth: 0 };
const days = Array.from({ length: 14 }, (_, i) => ({
  day: `2026-12-${String(i + 1).padStart(2, '0')}`,
  signups: i < 7 ? 1 : 2,
  active: i === 6 ? 20 : 30,
  messages: i < 7 ? 20 : 10,
  games: 0,
  episodes: i < 7 ? 0 : 1,
}));
const api = (ok = true) =>
  vi.fn(async (url: string) => ({
    ok,
    json: async () =>
      url.includes('overview') ? overview : url.includes('daily') ? days : { levels: {} },
  }));

beforeEach(() => ensureSession.mockResolvedValue({ accessToken: 'tok' }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('compare les 7 derniers jours aux 7 précédents', () => {
  const [users, active, messages, episodes] = toKpis(overview, days);
  expect(users).toMatchObject({ value: 1248, delta: (14 / 1234) * 100 });
  expect(users?.series.at(-1)).toBe(1248);
  expect(active).toMatchObject({ value: 30, delta: 50 });
  expect(messages).toMatchObject({ value: 70, delta: -50 });
  // Semaine précédente vide : pas de pourcentage inventé.
  expect(episodes).toMatchObject({ value: 7, delta: null });
});

it('affiche les chiffres reçus', async () => {
  vi.stubGlobal('fetch', api());
  render(<AdminKpis />);
  expect(await screen.findByText(t.users)).toBeTruthy();
  expect(screen.getByText(/^1\s248$/)).toBeTruthy();
  expect(screen.getByText('-50 %')).toBeTruthy();
});

it('propose de réessayer quand les chiffres ne viennent pas', async () => {
  vi.stubGlobal('fetch', api(false));
  render(<AdminKpis />);
  const retry = await screen.findByRole('button', { name: t.retry });
  vi.stubGlobal('fetch', api());
  fireEvent.click(retry);
  expect(await screen.findByText(t.messages)).toBeTruthy();
});

it('compare 14 jours aux 14 précédents quand la période change', () => {
  const [, , messages] = toKpis(overview, days, 14);
  // 14 jours disponibles : rien avant, donc pas de pourcentage inventé.
  expect(messages).toMatchObject({ value: 210, delta: null });
});

it('recharge les chiffres sur la période choisie', async () => {
  const fetchMock = api();
  vi.stubGlobal('fetch', fetchMock);
  render(<AdminKpis />);
  await screen.findByText(t.users);
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining('daily?days=14'),
    expect.anything(),
  );
  fireEvent.click(screen.getByRole('button', { name: t.periodDays.replace('{n}', '30') }));
  await screen.findByText(t.users);
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining('daily?days=60'),
    expect.anything(),
  );
  expect(
    screen
      .getByRole('button', { name: t.periodDays.replace('{n}', '30') })
      .getAttribute('aria-pressed'),
  ).toBe('true');
});
