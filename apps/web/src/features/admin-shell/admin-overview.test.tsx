import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
const { AdminOverview } = await import('./admin-overview');

const t = fr.adminShell.overview;
const ready = { status: 'ok', checks: { database: 'up' }, ai: { llm: 'real', stt: 'fake' } };
const entry = (id: string, admin: string | null) => ({
  id,
  admin,
  action: 'state',
  detail: `Action ${id}`,
  createdAt: '2026-12-17T09:00:00Z',
  target: null,
});

const serve = (routes: Record<string, () => Response>) =>
  vi.stubGlobal('fetch', (url: string) => {
    const key = Object.keys(routes).find((k) => url.includes(k));
    return Promise.resolve(routes[key ?? '']?.() ?? new Response(null, { status: 500 }));
  });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('liste ce qu’il y a à faire, l’état des services et les cinq dernières actions', async () => {
  serve({
    todo: () => Response.json({ draftStatuses: 3, plannedAnnouncements: 0 }),
    'health/ready': () => Response.json(ready),
    log: () =>
      Response.json({
        items: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => entry(id, id === 'a' ? null : 'Awa')),
        nextCursor: null,
      }),
  });
  render(<AdminOverview />);
  expect(await screen.findByText('3 statuts à relire')).toBeDefined();
  expect(screen.queryByText(/annonces programmées/)).toBeNull();
  expect(await screen.findByText(t.services.database)).toBeDefined();
  expect(screen.getByText(t.up)).toBeDefined();
  expect(screen.getByText(t.real)).toBeDefined();
  expect(screen.getByText(t.simulated)).toBeDefined();
  expect(await screen.findByText('Action a')).toBeDefined();
  expect(screen.queryByText('Action f')).toBeNull();
  expect(screen.getByText(new RegExp(t.someone))).toBeDefined();
  expect(screen.getByRole('link', { name: t.seeAll }).getAttribute('href')).toBe('/admin/log');
});

it('dit quand rien n’attend et qu’aucune action n’est enregistrée', async () => {
  serve({
    todo: () => Response.json({ draftStatuses: 0, plannedAnnouncements: 0 }),
    'health/ready': () => Response.json(ready),
    log: () => Response.json({ items: [], nextCursor: null }),
  });
  render(<AdminOverview />);
  expect(await screen.findByText(t.nothing)).toBeDefined();
  expect(await screen.findByText(t.noActivity)).toBeDefined();
});

it('montre un service qui ne répond pas, d’après la réponse 503', async () => {
  serve({
    todo: () => Response.json({ draftStatuses: 0, plannedAnnouncements: 1 }),
    'health/ready': () =>
      Response.json(
        { code: 'NOT_READY', details: { checks: { database: 'down' } } },
        { status: 503 },
      ),
    log: () => Response.json({ items: [], nextCursor: null }),
  });
  render(<AdminOverview />);
  expect(await screen.findByText(t.down)).toBeDefined();
  expect(screen.getByRole('link', { name: /1 annonces programmées/ }).getAttribute('href')).toBe(
    '/admin/announcements',
  );
});

it('signale chaque carte qui ne se charge pas', async () => {
  serve({});
  render(<AdminOverview />);
  expect(await screen.findAllByText(t.error)).toHaveLength(3);
});
