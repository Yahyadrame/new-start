import { cleanup, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

// jsdom ne mesure rien : la courbe est remplacée, on vérifie ses données et le tableau.
const Box = ({ children }: { children?: ReactNode }) => <>{children}</>;
const none = () => null;
vi.mock('recharts', () => ({
  AreaChart: Box,
  Area: none,
  CartesianGrid: none,
  Tooltip: none,
  XAxis: none,
  YAxis: none,
}));
const { AdminCharts } = await import('./admin-charts');

const t = fr.adminShell.home;
const days = [{ day: '2026-12-14', signups: 0, active: 42, messages: 0, games: 0, episodes: 0 }];

afterEach(cleanup);

it('donne la courbe aussi en tableau', () => {
  render(<AdminCharts days={days} levels={{}} />);
  const row = within(screen.getByRole('table')).getByRole('row', { name: /lun\. 14/ });
  expect(row.textContent).toContain('42');
});

it('montre la part de chaque niveau, sans C2 tant que personne ne l’a', () => {
  render(<AdminCharts days={days} levels={{ A1: 3, B1: 1 }} />);
  const list = within(screen.getByRole('list', { name: t.levels }));
  expect(list.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'A175 %',
    'A20 %',
    'B125 %',
    'B20 %',
    'C10 %',
  ]);
});
