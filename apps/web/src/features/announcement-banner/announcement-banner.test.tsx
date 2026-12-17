import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
const { AnnouncementBanner } = await import('./announcement-banner');

const t = fr.announcementBanner;
const item = (button: { label: string; path: string } | null = null) => ({
  id: 'a1',
  title: 'Nouveau jeu',
  body: 'Viens essayer.',
  startsAt: '2026-12-01T00:00:00Z',
  endsAt: null,
  channels: ['banner'],
  button,
});
const calls: { url: string; method?: string | undefined }[] = [];
const serve = (found: unknown, ok = true) =>
  vi.stubGlobal('fetch', (url: string, init?: { method?: string }) => {
    calls.push({ url, method: init?.method });
    return Promise.resolve(
      url.endsWith('banner')
        ? new Response(JSON.stringify(found), { status: ok ? 200 : 500 })
        : new Response(null, { status: 204 }),
    );
  });

beforeEach(() => {
  localStorage.clear();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
});
afterEach(() => {
  cleanup();
  calls.length = 0;
  vi.unstubAllGlobals();
});

it('montre l’annonce avec son bouton et compte une vue', async () => {
  serve(item({ label: 'Jouer', path: '/games' }));
  render(<AnnouncementBanner />);
  expect(await screen.findByText('Nouveau jeu')).toBeDefined();
  expect(screen.getByRole('link', { name: 'Jouer' }).getAttribute('href')).toBe('/games');
  await waitFor(() =>
    expect(calls).toContainEqual({ url: '/api/announcements/a1/view', method: 'POST' }),
  );
});

it('ne montre pas un bouton qui sortirait de l’appli', async () => {
  serve(item({ label: 'Go', path: '//evil.example' }));
  render(<AnnouncementBanner />);
  await screen.findByText('Nouveau jeu');
  expect(screen.queryByRole('link')).toBeNull();
});

it('se ferme et ne revient pas pour la même annonce', async () => {
  serve(item());
  const first = render(<AnnouncementBanner />);
  fireEvent.click(await screen.findByRole('button', { name: t.close }));
  expect(screen.queryByText('Nouveau jeu')).toBeNull();
  first.unmount();
  render(<AnnouncementBanner />);
  await waitFor(() => expect(calls.filter((c) => c.url.endsWith('banner'))).toHaveLength(2));
  expect(screen.queryByText('Nouveau jeu')).toBeNull();
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
});

it('reste discret sans annonce, sans session ou en cas d’erreur', async () => {
  serve(null);
  render(<AnnouncementBanner />);
  await waitFor(() => expect(calls).toHaveLength(1));
  expect(screen.queryByRole('region')).toBeNull();
  cleanup();
  serve(null, false);
  render(<AnnouncementBanner />);
  await waitFor(() => expect(calls).toHaveLength(2));
  cleanup();
  ensureSession.mockResolvedValue(null);
  render(<AnnouncementBanner />);
  await new Promise((r) => setTimeout(r, 20));
  expect(calls).toHaveLength(2);
  expect(screen.queryByRole('region')).toBeNull();
});
