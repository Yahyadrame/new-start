import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const router = { replace };
const ensureSession = vi.fn();
const fetchAnnouncementFeed = vi.fn();
const markAnnouncementsRead = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./chats-api', () => ({ fetchAnnouncementFeed, markAnnouncementsRead }));
const { AnnouncementsScreen } = await import('./announcements-screen');
const { CHATS_CHANGED } = await import('./chats-merge');

const t = fr.chats;
const item = (id: string, title: string) => ({
  id,
  title,
  body: `Détail ${id}`,
  startsAt: '2026-12-01T10:00:00.000Z',
  endsAt: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  fetchAnnouncementFeed.mockResolvedValue({
    items: [item('a1', 'Première'), item('a2', 'Seconde')],
    unread: 1,
  });
  markAnnouncementsRead.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe('AnnouncementsScreen', () => {
  it('affiche les annonces dans l’ordre reçu, sans champ de réponse', async () => {
    render(<AnnouncementsScreen />);
    await screen.findByText('Première');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Première',
      'Seconde',
    ]);
    expect(screen.getByText('Détail a2')).toBeTruthy();
    expect(screen.getByText(t.officialReadOnly)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('link', { name: fr.conversation.back }).getAttribute('href')).toBe(
      '/chats',
    );
  });

  it('marque le fil lu puis prévient la liste', async () => {
    const changed = vi.fn();
    window.addEventListener(CHATS_CHANGED, changed);
    render(<AnnouncementsScreen />);
    await waitFor(() => expect(changed).toHaveBeenCalled());
    expect(markAnnouncementsRead).toHaveBeenCalledWith('tok');
    window.removeEventListener(CHATS_CHANGED, changed);
  });

  it('dit quand il n’y a rien', async () => {
    fetchAnnouncementFeed.mockResolvedValue({ items: [], unread: 0 });
    render(<AnnouncementsScreen />);
    expect(await screen.findByText(t.officialEmpty)).toBeTruthy();
  });

  it('dit quand le chargement échoue', async () => {
    fetchAnnouncementFeed.mockRejectedValue(new Error('500'));
    render(<AnnouncementsScreen />);
    expect((await screen.findByRole('alert')).textContent).toBe(t.officialError);
    expect(markAnnouncementsRead).not.toHaveBeenCalled();
  });

  it('renvoie vers l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<AnnouncementsScreen />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
  });
});
