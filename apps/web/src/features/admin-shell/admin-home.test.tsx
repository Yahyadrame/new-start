import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('./admin-kpis', () => ({ AdminKpis: () => null }));
const { AdminHome } = await import('./admin-home');

afterEach(cleanup);

it('propose les trois raccourcis de la maquette', () => {
  render(<AdminHome />);
  const t = fr.adminShell.actions;
  expect(screen.getByRole('link', { name: t.newAnnouncement }).getAttribute('href')).toBe(
    '/admin/announcements',
  );
  for (const name of [t.importStatuses, t.generate]) {
    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe('/admin/statuses?tab=add');
  }
});
