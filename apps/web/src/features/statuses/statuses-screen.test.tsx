import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const fetchStatuses = vi.fn();
const markStatusViewed = vi.fn();
const fetchAnnouncements = vi.fn();
const loadContactAvatars = vi.fn();
// Un objet stable, comme le routeur de Next : sinon l'effet de chargement repart à chaque rendu.
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./statuses-api', () => ({ fetchStatuses, markStatusViewed, fetchAnnouncements }));
vi.mock('../../shared/avatar/contact-avatars', () => ({ loadContactAvatars }));
vi.mock('../../shared/avatar/contact-avatar', () => ({
  ContactAvatar: ({ name }: { name: string }) => <span>avatar {name}</span>,
}));
vi.mock('../../shared/navigation', () => ({
  BottomNav: () => <nav>barre du bas</nav>,
  NotificationsBell: () => <span>cloche</span>,
}));
const { StatusesScreen } = await import('./statuses-screen');

const t = fr.statuses;
const status = (postId: string, name: string, viewed: boolean) => ({
  postId,
  agent: { slug: name.toLowerCase(), name, initials: name.slice(0, 1), accent: 'en-US' },
  kind: 'WORD',
  headline: 'Mot du jour',
  bodyEn: 'borrow',
  bodyFr: 'emprunter',
  day: '2026-12-12',
  viewed,
});

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  markStatusViewed.mockResolvedValue(undefined);
  fetchAnnouncements.mockResolvedValue([]);
  fetchStatuses.mockResolvedValue([
    status('p1', 'Jade', false),
    status('p2', 'Sam', false),
    status('p3', 'Emma', true),
  ]);
});
afterEach(cleanup);

describe('StatusesScreen', () => {
  it('range les statuts en Nouveaux puis Déjà vus', async () => {
    render(<StatusesScreen />);
    const fresh = await screen.findByRole('region', { name: t.fresh });
    expect(within(fresh).getAllByRole('listitem')).toHaveLength(2);
    expect(within(fresh).getByText('Jade')).toBeTruthy();
    const seen = screen.getByRole('region', { name: t.seen });
    expect(within(seen).getAllByRole('listitem')).toHaveLength(1);
    expect(within(seen).getByText('Emma')).toBeTruthy();
    expect(fetchStatuses).toHaveBeenCalledWith('tok');
    expect(loadContactAvatars).toHaveBeenCalledWith('tok');
  });

  it('indique le contact comme IA et le type de contenu', async () => {
    render(<StatusesScreen />);
    const fresh = await screen.findByRole('region', { name: t.fresh });
    expect(within(fresh).getAllByText(t.aiBadge)).toHaveLength(2);
    expect(within(fresh).getAllByText(`Mot du jour · ${t.today}`)).toHaveLength(2);
  });

  it('cache la section Déjà vus quand tout est nouveau', async () => {
    fetchStatuses.mockResolvedValue([status('p1', 'Jade', false)]);
    render(<StatusesScreen />);
    await screen.findByRole('region', { name: t.fresh });
    expect(screen.queryByRole('region', { name: t.seen })).toBeNull();
  });

  it('dit quand il n’y a aucun statut', async () => {
    fetchStatuses.mockResolvedValue([]);
    render(<StatusesScreen />);
    expect(await screen.findByText(t.empty)).toBeTruthy();
  });

  it('affiche une erreur claire quand le chargement échoue', async () => {
    fetchStatuses.mockRejectedValue(new Error('boom'));
    render(<StatusesScreen />);
    expect((await screen.findByRole('alert')).textContent).toBe(t.error);
  });

  it('renvoie à l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<StatusesScreen />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(fetchStatuses).not.toHaveBeenCalled();
  });

  it('ouvre le statut touché en plein écran et le note comme vu', async () => {
    render(<StatusesScreen />);
    fireEvent.click(await screen.findByRole('button', { name: /Sam/ }));
    expect(screen.getByRole('dialog', { name: 'Sam' })).toBeTruthy();
    await waitFor(() => expect(markStatusViewed).toHaveBeenCalledWith('tok', 'p2'));
  });

  it('fait passer le statut lu dans Déjà vus, sans perdre la file en cours', async () => {
    render(<StatusesScreen />);
    fireEvent.click(await screen.findByRole('button', { name: /Jade/ }));
    await waitFor(() => expect(markStatusViewed).toHaveBeenCalledWith('tok', 'p1'));
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    expect(screen.getByRole('dialog', { name: 'Sam' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    const seen = screen.getByRole('region', { name: t.seen });
    expect(within(seen).getAllByRole('listitem')).toHaveLength(3);
  });

  it('garde la lecture même si le « vu » n’est pas enregistré', async () => {
    markStatusViewed.mockRejectedValue(new Error('hors ligne'));
    render(<StatusesScreen />);
    fireEvent.click(await screen.findByRole('button', { name: /Jade/ }));
    await waitFor(() => expect(markStatusViewed).toHaveBeenCalled());
    expect(screen.getByRole('dialog', { name: 'Jade' })).toBeTruthy();
  });

  it('affiche les annonces en tête, et rien quand il n’y en a pas', async () => {
    fetchAnnouncements.mockResolvedValue([
      { id: 'a1', title: 'Nouvelle série', body: 'Elle arrive.' },
    ]);
    render(<StatusesScreen />);
    const section = await screen.findByRole('region', { name: t.announcements });
    expect(within(section).getByText('Nouvelle série')).toBeTruthy();
    expect(within(section).getByText('Elle arrive.')).toBeTruthy();
    cleanup();
    fetchAnnouncements.mockResolvedValue([]);
    render(<StatusesScreen />);
    await screen.findByRole('region', { name: t.fresh });
    expect(screen.queryByRole('region', { name: t.announcements })).toBeNull();
  });

  it('garde les statuts lisibles quand les annonces échouent', async () => {
    fetchAnnouncements.mockRejectedValue(new Error('500'));
    render(<StatusesScreen />);
    expect(await screen.findByRole('region', { name: t.fresh })).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.announcements })).toBeNull();
  });
});
