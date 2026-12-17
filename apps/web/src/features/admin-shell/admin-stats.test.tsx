import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminStats } from './admin-stats';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));

const t = fr.adminShell.stats;

const retention = {
  d1: { users: 50, returned: 21 },
  d7: { users: 0, returned: 0 },
  weeks: [{ week: '2026-11-30', users: 20, returned: 5 }],
};
const breakdown = {
  levels: { A1: 3, B1: 1 },
  goals: {},
  locales: { fr: 9, wo: 1 },
  ages: { '18-': 1, '19-25': 3, '26-35': 0, '36+': 0, unknown: 0 },
  episodes: {},
};

const serve = (data: { retention: object; breakdown: object }) =>
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve(Response.json(url.includes('retention') ? data.retention : data.breakdown)),
  );

const rows = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('donne le retour à J1 et J7 sans inventer de taux quand personne n’est compté', async () => {
  serve({ retention, breakdown });
  render(<AdminStats />);
  expect(await screen.findByText('42 %')).toBeDefined();
  expect(screen.getByText('21 sur 50 inscrits')).toBeDefined();
  expect(screen.getByText(t.noData)).toBeDefined();
  expect(rows(t.weeks)).toEqual(['30 nov.25 %']);
});

it('montre les profils par niveau, langue et âge', async () => {
  serve({ retention, breakdown });
  render(<AdminStats />);
  fireEvent.mouseDown(await screen.findByRole('tab', { name: t.profiles }));
  expect(rows(t.level)[0]).toBe('A175 %');
  expect(rows(t.language)).toEqual(['français90 %', 'wolof10 %']);
  expect(rows(t.age)).toEqual(['18 et moins25 %', '19-2575 %', '26-350 %', '36 et plus0 %']);
});

it('propose de réessayer quand les chiffres n’arrivent pas', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })));
  render(<AdminStats />);
  expect((await screen.findByRole('alert')).textContent).toContain(fr.adminShell.home.error);
  serve({ retention, breakdown });
  fireEvent.click(screen.getByRole('button', { name: fr.adminShell.home.retry }));
  expect(await screen.findByText('42 %')).toBeDefined();
});
