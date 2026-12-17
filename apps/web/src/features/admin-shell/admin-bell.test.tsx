import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminBell } from './admin-bell';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));

const t = fr.adminShell.bell;
const todo = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(body, { status })));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('annonce le nombre de choses en attente et les liste', async () => {
  todo({ draftStatuses: 3, plannedAnnouncements: 1 });
  render(<AdminBell />);
  const bell = await screen.findByRole('button', { name: t.labelCount.replace('{n}', '4') });
  fireEvent.click(bell);
  expect((await screen.findByRole('link', { name: /3 statuts/ })).getAttribute('href')).toBe(
    '/admin/statuses',
  );
  expect(screen.getByRole('link', { name: /1 annonces/ }).getAttribute('href')).toBe(
    '/admin/announcements',
  );
});

it('dit que rien n’attend quand tout est fait', async () => {
  todo({ draftStatuses: 0, plannedAnnouncements: 0 });
  render(<AdminBell />);
  fireEvent.click(await screen.findByRole('button', { name: t.label }));
  expect(await screen.findByText(t.nothing)).toBeDefined();
});

it('signale une lecture impossible', async () => {
  todo({}, 500);
  render(<AdminBell />);
  fireEvent.click(await screen.findByRole('button', { name: t.label }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.error);
});
