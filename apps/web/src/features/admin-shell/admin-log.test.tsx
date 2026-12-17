import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { AdminLog } from './admin-log';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));

const t = fr.adminShell.journal;
const entry = (id: string, admin: string | null) => ({
  id,
  admin,
  action: 'announcement',
  detail: `Annonce ${id}`,
  target: null,
  createdAt: '2026-12-17T10:00:00Z',
});
const urls: string[] = [];
const serve = (pages: object[]) =>
  vi.stubGlobal('fetch', (url: string) => {
    urls.push(url);
    return Promise.resolve(Response.json(pages.shift()));
  });

afterEach(() => {
  cleanup();
  urls.length = 0;
  vi.unstubAllGlobals();
});

it('liste les actions avec leur auteur, même si son compte n’existe plus', async () => {
  serve([{ items: [entry('a', 'Awa'), entry('b', null)], nextCursor: null }]);
  render(<AdminLog />);
  expect(await screen.findByText(/par Awa/)).toBeDefined();
  expect(screen.getByText(new RegExp(`par ${t.unknown}`))).toBeDefined();
  expect(screen.queryByRole('button', { name: t.more })).toBeNull();
});

it('ajoute la page suivante avec son curseur', async () => {
  serve([
    { items: [entry('a', 'Awa')], nextCursor: 'c1' },
    { items: [entry('b', 'Awa')], nextCursor: null },
  ]);
  render(<AdminLog />);
  fireEvent.click(await screen.findByRole('button', { name: t.more }));
  expect(await screen.findByText('Annonce b')).toBeDefined();
  expect(screen.getByText('Annonce a')).toBeDefined();
  expect(urls[1]).toBe('/api/admin/log?cursor=c1');
});

it('filtre par type et dit quand il n’y a rien', async () => {
  serve([
    { items: [entry('a', 'Awa')], nextCursor: null },
    { items: [], nextCursor: null },
  ]);
  render(<AdminLog />);
  await screen.findByText('Annonce a');
  fireEvent.click(screen.getByRole('button', { name: t.actions.account }));
  expect(await screen.findByText(t.empty)).toBeDefined();
  expect(urls[1]).toBe('/api/admin/log?action=account');
});

it('propose de réessayer quand le journal ne charge pas', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })));
  render(<AdminLog />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});
