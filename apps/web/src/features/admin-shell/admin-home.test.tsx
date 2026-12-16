import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminHome } from './admin-home';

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
