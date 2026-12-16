import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
const api = {
  fetchAdminAnnouncements: vi.fn(),
  createAnnouncement: vi.fn(),
  deleteAnnouncement: vi.fn(),
};
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./admin-announcements-api', () => api);
const { AdminAnnouncements } = await import('./admin-announcements');

const t = fr.adminStatuses.announcements;
const live = {
  id: 'a1',
  title: 'Nouvelle série',
  body: 'Elle arrive.',
  startsAt: '2026-12-01T00:00:00Z',
  endsAt: null,
};
const dated = { ...live, id: 'a2', title: 'Soldes', endsAt: '2999-01-01T00:00:00Z' };
const over = { ...live, id: 'a3', title: 'Ancienne', endsAt: '2020-01-01T00:00:00Z' };

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  api.fetchAdminAnnouncements.mockResolvedValue([live, dated, over]);
  api.createAnnouncement.mockResolvedValue(live);
  api.deleteAnnouncement.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe('AdminAnnouncements', () => {
  it('est une page à part, avec son titre', () => {
    render(<AdminAnnouncements />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.title);
  });

  it('liste les annonces avec leur période', async () => {
    render(<AdminAnnouncements />);
    expect(await screen.findByText('Nouvelle série')).toBeTruthy();
    expect(screen.getByText(t.noEnd)).toBeTruthy();
    expect(screen.getByText(t.ended)).toBeTruthy();
    expect(screen.getByText(/Jusqu'au/)).toBeTruthy();
  });

  it('indique quand il n’y en a aucune', async () => {
    api.fetchAdminAnnouncements.mockResolvedValue([]);
    render(<AdminAnnouncements />);
    expect(await screen.findByText(t.empty)).toBeTruthy();
  });

  it('publie, vide le formulaire et recharge', async () => {
    render(<AdminAnnouncements />);
    await screen.findByText('Nouvelle série');
    fireEvent.change(screen.getByLabelText(t.titleLabel), { target: { value: 'Salut' } });
    fireEvent.change(screen.getByLabelText(t.bodyLabel), { target: { value: 'Un message' } });
    fireEvent.change(screen.getByLabelText(t.endsLabel), { target: { value: '2999-01-01T10:00' } });
    fireEvent.click(screen.getByRole('button', { name: t.publish }));
    await waitFor(() => expect(api.createAnnouncement).toHaveBeenCalled());
    const [token, input] = api.createAnnouncement.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(token).toBe('tok');
    expect(input).toMatchObject({ title: 'Salut', body: 'Un message' });
    expect(String(input.endsAt)).toMatch(/^2999-01-01T/);
    await waitFor(() => expect(api.fetchAdminAnnouncements).toHaveBeenCalledTimes(2));
    expect((screen.getByLabelText(t.titleLabel) as HTMLInputElement).value).toBe('');
  });

  it('envoie une fin nulle quand le champ est vide', async () => {
    render(<AdminAnnouncements />);
    await screen.findByText('Nouvelle série');
    fireEvent.change(screen.getByLabelText(t.titleLabel), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText(t.bodyLabel), { target: { value: 'B' } });
    fireEvent.click(screen.getByRole('button', { name: t.publish }));
    await waitFor(() =>
      expect(api.createAnnouncement).toHaveBeenCalledWith('tok', {
        title: 'A',
        body: 'B',
        endsAt: null,
      }),
    );
  });

  it('supprime une annonce puis recharge', async () => {
    render(<AdminAnnouncements />);
    await screen.findByText('Soldes');
    fireEvent.click(screen.getByRole('button', { name: t.removeFor.replace('{title}', 'Soldes') }));
    await waitFor(() => expect(api.deleteAnnouncement).toHaveBeenCalledWith('tok', 'a2'));
    await waitFor(() => expect(api.fetchAdminAnnouncements).toHaveBeenCalledTimes(2));
  });

  it('montre une erreur quand l’enregistrement échoue, ou quand le chargement échoue', async () => {
    api.createAnnouncement.mockRejectedValue(new Error('400'));
    render(<AdminAnnouncements />);
    await screen.findByText('Nouvelle série');
    fireEvent.change(screen.getByLabelText(t.titleLabel), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText(t.bodyLabel), { target: { value: 'B' } });
    fireEvent.click(screen.getByRole('button', { name: t.publish }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.saveError);
    cleanup();
    api.fetchAdminAnnouncements.mockRejectedValue(new Error('500'));
    render(<AdminAnnouncements />);
    expect((await screen.findByRole('alert')).textContent).toBe(t.loadError);
  });

  it('ne fait rien sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<AdminAnnouncements />);
    await waitFor(() => expect(ensureSession).toHaveBeenCalled());
    expect(api.fetchAdminAnnouncements).not.toHaveBeenCalled();
  });
});
