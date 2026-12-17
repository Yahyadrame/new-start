import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const ensureSession = vi.fn();
const api = {
  fetchAdminAnnouncements: vi.fn(),
  createAnnouncement: vi.fn(),
  deleteAnnouncement: vi.fn(),
  updateAnnouncement: vi.fn(),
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
  channels: ['status', 'banner'] as const,
  button: { label: 'Voir', path: '/games' },
  views: 12,
};
const dated = { ...live, id: 'a2', title: 'Soldes', endsAt: '2999-01-01T00:00:00Z' };
const later = { ...live, id: 'a4', title: 'Bonne année', startsAt: '2999-01-01T12:00:00Z' };
const over = { ...live, id: 'a3', title: 'Ancienne', endsAt: '2020-01-01T00:00:00Z' };

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  api.fetchAdminAnnouncements.mockResolvedValue([live, dated, later, over]);
  api.updateAnnouncement.mockResolvedValue(undefined);
  api.createAnnouncement.mockResolvedValue(live);
  api.deleteAnnouncement.mockResolvedValue(undefined);
});
afterEach(cleanup);

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const tab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 });
const mount = async () => {
  render(<AdminAnnouncements />);
  await screen.findByText('Nouvelle série');
};

describe('AdminAnnouncements', () => {
  it('range les annonces en cours, programmées et terminées', async () => {
    await mount();
    expect(screen.getByText(new RegExp(t.noEnd))).toBeTruthy();
    expect(screen.getByText(/Jusqu'au 1(er)? janvier/)).toBeTruthy();
    expect(screen.queryByText('Ancienne')).toBeNull();
    tab(t.tabs.planned);
    expect(screen.getByText(/À partir du 1(er)? janvier/)).toBeTruthy();
    expect(screen.getByText(t.chips.planned)).toBeTruthy();
    tab(t.tabs.over);
    expect(screen.getByText(/Terminée le 1(er)? janvier/)).toBeTruthy();
  });

  it('indique quand un onglet est vide', async () => {
    api.fetchAdminAnnouncements.mockResolvedValue([]);
    render(<AdminAnnouncements />);
    expect(await screen.findByText(t.empty.live)).toBeTruthy();
  });

  it('publie tout de suite, ferme la fenêtre et recharge', async () => {
    await mount();
    click(t.create);
    fill(t.titleLabel, 'Salut');
    fill(t.bodyLabel, 'Un message');
    click(t.publish);
    await waitFor(() =>
      expect(api.createAnnouncement).toHaveBeenCalledWith('tok', {
        title: 'Salut',
        body: 'Un message',
        startsAt: null,
        endsAt: null,
        channels: ['status'],
        button: null,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(api.fetchAdminAnnouncements).toHaveBeenCalledTimes(2);
  });

  it('modifie une annonce avec ses valeurs déjà remplies', async () => {
    await mount();
    click(t.editFor.replace('{title}', 'Soldes'));
    expect((screen.getByLabelText(t.titleLabel) as HTMLInputElement).value).toBe('Soldes');
    fill(t.endsLabel, '2999-02-01T10:00');
    click(t.save);
    await waitFor(() => expect(api.updateAnnouncement).toHaveBeenCalled());
    const [token, id, input] = api.updateAnnouncement.mock.calls[0] as [
      string,
      string,
      Record<string, string>,
    ];
    expect([token, id]).toEqual(['tok', 'a2']);
    expect(input.startsAt).toBe('2026-12-01T00:00:00.000Z');
    expect(input.endsAt).toMatch(/^2999-02-01T/);
  });

  it('montre les canaux et les vues de chaque annonce', async () => {
    await mount();
    expect(screen.getAllByText(/Fil New Start, Bannière/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/12 vues/).length).toBeGreaterThan(0);
  });

  it('publie sur la bannière avec un bouton, et montre l’aperçu', async () => {
    await mount();
    click(t.create);
    fill(t.titleLabel, 'Salut');
    fill(t.bodyLabel, 'Un message');
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(t.channels.banner.label) }));
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(t.channels.status.label) }));
    fill(t.buttonLabel, 'Jouer');
    fill(t.buttonPath, '/games');
    const preview = screen.getByRole('region', { name: t.previewLabel });
    expect(preview.textContent).toContain('Salut');
    expect(preview.textContent).toContain('Jouer');
    click(t.publish);
    await waitFor(() =>
      expect(api.createAnnouncement).toHaveBeenCalledWith(
        'tok',
        expect.objectContaining({
          channels: ['banner'],
          button: { label: 'Jouer', path: '/games' },
        }),
      ),
    );
  });

  it('empêche de publier sans canal ou avec la moitié d’un bouton', async () => {
    await mount();
    click(t.create);
    fill(t.titleLabel, 'Salut');
    fill(t.bodyLabel, 'Un message');
    fill(t.buttonLabel, 'Jouer');
    expect(screen.getByText(t.buttonBoth)).toBeTruthy();
    expect((screen.getByRole('button', { name: t.publish }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fill(t.buttonLabel, '');
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(t.channels.status.label) }));
    expect(screen.getByText(t.noChannel)).toBeTruthy();
    expect((screen.getByRole('button', { name: t.publish }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it('supprime depuis la fenêtre de modification', async () => {
    await mount();
    click(t.editFor.replace('{title}', 'Soldes'));
    click(t.removeFor.replace('{title}', 'Soldes'));
    await waitFor(() => expect(api.deleteAnnouncement).toHaveBeenCalledWith('tok', 'a2'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('garde la saisie et montre l’erreur quand l’enregistrement échoue', async () => {
    api.createAnnouncement.mockRejectedValue(new Error('400'));
    await mount();
    click(t.create);
    fill(t.titleLabel, 'A');
    fill(t.bodyLabel, 'B');
    click(t.publish);
    expect((await screen.findByRole('alert')).textContent).toBe(t.saveError);
    expect((screen.getByLabelText(t.titleLabel) as HTMLInputElement).value).toBe('A');
  });

  it('montre une erreur quand le chargement échoue', async () => {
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
