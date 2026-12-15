import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminHome } from './admin-home';

afterEach(cleanup);

it("affiche l'accueil avec un lien vers les statuts", () => {
  render(<AdminHome />);
  expect(screen.getByRole('heading', { name: fr.adminShell.home.title })).toBeTruthy();
  expect(screen.getByRole('link', { name: fr.adminShell.home.statuses }).getAttribute('href')).toBe(
    '/admin/statuses',
  );
});
