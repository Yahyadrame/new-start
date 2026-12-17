import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
const { AdminRevenue } = await import('./admin-revenue');

const t = fr.adminShell.revenue;
const serve = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(JSON.stringify(body), { status })));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('annonce le paiement désactivé et liste les offres avec leurs prix', async () => {
  serve([
    {
      code: 'monthly',
      nameFr: 'Mensuel',
      periodDays: 30,
      renews: true,
      prices: [
        { currency: 'USD', amountMinor: 499 },
        { currency: 'XOF', amountMinor: 2500 },
      ],
    },
    { code: 'week', nameFr: 'Semaine', periodDays: 7, renews: false, prices: [] },
  ]);
  render(<AdminRevenue />);
  expect(screen.getByText(t.disabled)).toBeDefined();
  expect(await screen.findByText('Mensuel')).toBeDefined();
  expect(screen.getByText('1 mois')).toBeDefined();
  expect(screen.getByText(t.renews)).toBeDefined();
  expect(screen.getByText(/4,99/)).toBeDefined();
  expect(screen.getByText(/2\s?500\sFCFA/)).toBeDefined();
  expect(screen.getByText('7 jours')).toBeDefined();
  expect(screen.getByText(t.oneOff)).toBeDefined();
});

it('dit quand aucune offre n’est enregistrée', async () => {
  serve([]);
  render(<AdminRevenue />);
  expect(await screen.findByText(t.none)).toBeDefined();
});

it('propose de réessayer quand le chargement échoue', async () => {
  serve({}, 500);
  render(<AdminRevenue />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});
