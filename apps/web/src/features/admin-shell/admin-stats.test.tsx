import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminStats } from './admin-stats';

vi.mock('recharts', () => ({
  AreaChart: ({ children }: { children?: unknown }) => <>{children as never}</>,
  Area: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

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
  goals: { WORK: 3, TRAVEL: 1 },
  locales: { fr: 9, wo: 1 },
  ages: { '18-': 1, '19-25': 3, '26-35': 0, '36+': 0, unknown: 0 },
  episodes: { s1e02: 4, s1e01: 9 },
};

const days = [{ day: '2026-12-14', signups: 2, active: 7, messages: 30, games: 5, episodes: 1 }];

const open = async (name: string) => fireEvent.mouseDown(await screen.findByRole('tab', { name }));

const serve = (data: { retention: object; breakdown: object }) =>
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve(
      Response.json(
        url.includes('retention') ? data.retention : url.includes('daily') ? days : data.breakdown,
      ),
    ),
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
  await open(t.retention);
  expect(screen.getByText('42 %')).toBeDefined();
  expect(screen.getByText('21 sur 50 inscrits')).toBeDefined();
  expect(screen.getByText(t.noData)).toBeDefined();
  expect(rows(t.weeks)).toEqual(['30 nov.25 %']);
});

it('montre les profils par niveau, langue et âge', async () => {
  serve({ retention, breakdown });
  render(<AdminStats />);
  await open(t.profiles);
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
  expect(await screen.findByRole('tab', { name: t.activity })).toBeDefined();
});

it('ouvre sur l’activité, avec les trois courbes en tableau', async () => {
  serve({ retention, breakdown });
  render(<AdminStats />);
  expect(await screen.findByRole('heading', { name: t.messagesByDay })).toBeDefined();
  expect(screen.getAllByRole('table')).toHaveLength(3);
});

it('montre l’apprentissage : objectifs, jeux et épisodes dans l’ordre', async () => {
  serve({ retention, breakdown });
  render(<AdminStats />);
  await open(t.learning);
  expect(rows(t.goals)).toEqual(['Travail75 %', 'Voyager25 %']);
  expect(rows(t.gamesByDay)).toEqual(['lun.5']);
  expect(rows(t.episodes)).toEqual(['Ép. 19', 'Ép. 24']);
});
