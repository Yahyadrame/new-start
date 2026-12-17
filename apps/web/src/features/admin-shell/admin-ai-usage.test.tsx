import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
const { AdminAiUsageCard } = await import('./admin-ai-usage');

const t = fr.adminShell.aiUsage;
const totals = { calls: 1200, failures: 7, fallbacks: 30, inputTokens: 1000, outputTokens: 500 };
const usage = (over: object = {}) => ({
  days: [
    { day: '2026-12-16', ...totals },
    { day: '2026-12-17', ...totals },
  ],
  providers: [
    { kind: 'llm', provider: 'groq/modele', cost: 1.5, ...totals },
    { kind: 'tts', provider: 'gemini', cost: null, ...totals, calls: 3 },
  ],
  totals,
  cost: 1.5,
  currency: 'EUR',
  monthlyCap: 2000,
  ...over,
});
const serve = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(JSON.stringify(body), { status })));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('montre les totaux, le coût, le plafond et chaque fournisseur', async () => {
  serve(usage());
  render(<AdminAiUsageCard />);
  expect(await screen.findByText('groq/modele')).toBeDefined();
  expect(screen.getAllByText('1 200').length).toBeGreaterThan(0);
  expect(screen.getAllByText(/1,50/).length).toBeGreaterThan(0);
  expect(screen.getByText('Plafond du mois : 2 000 appels.')).toBeDefined();
  expect(screen.getByText(t.kinds.tts)).toBeDefined();
  expect(screen.getByText('–')).toBeDefined();
});

it('dit que les tarifs manquent au lieu d’inventer un coût', async () => {
  serve(usage({ cost: null, monthlyCap: null, providers: [] }));
  render(<AdminAiUsageCard />);
  expect(await screen.findByText(t.noPrice)).toBeDefined();
  expect(screen.getByText(t.none)).toBeDefined();
  expect(screen.queryByText(/Plafond du mois/)).toBeNull();
});

it('écrit un montant même avec une devise inconnue du navigateur', async () => {
  serve(usage({ currency: 'XFA!' }));
  render(<AdminAiUsageCard />);
  expect((await screen.findAllByText(/1\.50 XFA!/)).length).toBeGreaterThan(0);
});

it('propose de réessayer quand le chargement échoue', async () => {
  serve({}, 500);
  render(<AdminAiUsageCard />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});
