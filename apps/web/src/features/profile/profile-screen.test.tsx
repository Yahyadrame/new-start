import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const getMe = vi.fn();
const patchMe = vi.fn();
const exportMe = vi.fn();
const logoutApi = vi.fn();
const deleteMe = vi.fn();
const setSession = vi.fn();
const listNotebook = vi.fn();
const enable = vi.fn();
const disable = vi.fn();
const getVoiceConsent = vi.fn();
const getPhotoConsent = vi.fn();
const setVoiceConsent = vi.fn();
const setPhotoConsent = vi.fn();
let push = { status: 'off', busy: false, failed: false };
// Un objet stable, comme le routeur de Next : sinon l'effet de chargement repart à chaque rendu.
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../../shared/auth/session', () => ({ ensureSession, setSession }));
vi.mock('../../shared/push/use-push', () => ({ usePush: () => ({ ...push, enable, disable }) }));
vi.mock('../../shared/navigation', () => ({
  BottomNav: () => <nav aria-label="Navigation principale" />,
  NotificationsBell: () => <span>cloche</span>,
}));
vi.mock('./profile-api', () => ({
  getMe,
  patchMe,
  exportMe,
  deleteMe,
  listNotebook,
  logout: logoutApi,
}));
vi.mock('../../shared/voice-consent/voice-consent-api', () => ({
  PHOTO_DECLINED_KEY: 'ns.photo-consent-declined',
  getVoiceConsent,
  getPhotoConsent,
  setVoiceConsent,
  setPhotoConsent,
}));
const { ProfileScreen } = await import('./profile-screen');
import type { Section } from './sections';

const t = fr.profile;
const me = {
  id: 'u',
  firstName: 'Awa',
  goal: 'WORK',
  interests: ['MUSIC'],
  birthYear: 2000,
  level: 'B1',
  theme: 'SYSTEM',
  reminderTime: null,
  timezone: 'Africa/Dakar',
  dailyGoalMin: 15,
  preferredAccent: 'en-US',
  dataSaver: false,
  chatBackground: 'NONE',
  avatar: null,
  pausedUntil: null,
  role: 'USER',
};

beforeEach(() => {
  vi.clearAllMocks();
  push = { status: 'off', busy: false, failed: false };
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  listNotebook.mockResolvedValue([]);
  getVoiceConsent.mockResolvedValue(true);
  getPhotoConsent.mockResolvedValue(false);
  setVoiceConsent.mockResolvedValue(undefined);
  setPhotoConsent.mockResolvedValue(undefined);
  getMe.mockResolvedValue(me);
  patchMe.mockImplementation(async (_token: string, patch: object) => ({ ...me, ...patch }));
});
afterEach(cleanup);

const open = async (section?: Section) => {
  render(section ? <ProfileScreen section={section} /> : <ProfileScreen />);
  await waitFor(() => expect(screen.queryByText(t.loading)).toBeNull());
  await screen.findByRole('navigation', { name: fr.nav.label });
};

describe('ProfileScreen', () => {
  it('renvoie vers l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<ProfileScreen />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(getMe).not.toHaveBeenCalled();
  });

  it('ne montre la ligne Administration qu’aux administrateurs', async () => {
    await open();
    expect(screen.queryByText(fr.adminStatuses.profileRow.title)).toBeNull();
    cleanup();
    getMe.mockResolvedValue({ ...me, role: 'ADMIN' });
    await open();
    const link = screen.getByRole('link', { name: new RegExp(fr.adminStatuses.profileRow.title) });
    expect(link.getAttribute('href')).toBe('/admin/statuses');
  });

  it('met la cloche des notifications dans l’en-tête, à côté du titre', async () => {
    render(<ProfileScreen />);
    await screen.findByText('Awa');
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.parentElement?.tagName).toBe('HEADER');
    expect(heading.parentElement?.textContent).toContain('cloche');
  });

  it('affiche la navigation du bas, pour pouvoir quitter le profil', async () => {
    render(<ProfileScreen />);
    await screen.findByText('Awa');
    expect(screen.getByRole('navigation', { name: fr.nav.label })).toBeTruthy();
  });

  it('montre sur l’accueil le prénom, le niveau et une ligne par rubrique', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.title);
    expect(screen.getByText('Niveau B1')).toBeTruthy();
    const rows = within(screen.getByRole('navigation', { name: t.title })).getAllByRole('link');
    expect(rows.map((a) => a.getAttribute('href'))).toEqual([
      '/profile/account',
      '/profile/learning',
      '/profile/notifications',
      '/profile/appearance',
      '/profile/notebook',
      '/profile/data',
    ]);
    expect(rows[1]?.textContent).toContain(t.sections.learning.title);
    expect(rows[1]?.textContent).toContain(t.sections.learning.hint);
    // Les réglages ne sont plus sur l'accueil.
    expect(screen.queryByLabelText(t.learning.dailyGoal)).toBeNull();
  });

  it('ouvre une rubrique avec un titre, une flèche de retour et ses réglages', async () => {
    await open('learning');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(t.sections.learning.title);
    expect(screen.getByRole('link', { name: t.back }).getAttribute('href')).toBe('/profile');
    expect(screen.queryByText('cloche')).toBeNull();
    expect((screen.getByLabelText(t.learning.dailyGoal) as HTMLSelectElement).value).toBe('15');
    expect((screen.getByLabelText(t.learning.accent) as HTMLSelectElement).value).toBe('en-US');
    expect(screen.getByRole('link', { name: t.learning.retakeLevel }).getAttribute('href')).toBe(
      '/profile/level',
    );
    // Pas de réglages d'une autre rubrique.
    expect(screen.queryByRole('switch', { name: t.reminders.reminder })).toBeNull();
  });

  it('range les rappels dans Notifications, sans heure tant que le rappel est coupé', async () => {
    await open('notifications');
    expect(
      screen.getByRole('switch', { name: t.reminders.reminder }).getAttribute('aria-checked'),
    ).toBe('false');
    expect(screen.queryByLabelText(t.reminders.reminderTime)).toBeNull();
  });

  it('reprend la mise en page des maquettes : avatar de 72 px, niveau en texte, lignes de 72 px', async () => {
    await open();
    const avatar = screen.getByRole('img', { name: 'Awa' });
    expect(avatar.className).toContain('size-[72px]');
    expect(avatar.closest('a')?.getAttribute('href')).toBe('/profile/account');
    expect(screen.getByText('Niveau B1').className).toContain('text-text-muted');
    expect(screen.getByRole('heading', { level: 1 }).className).toContain('text-[28px]');
    const row = screen.getAllByRole('link', { name: new RegExp(t.sections.learning.title) })[0];
    expect(row?.className).toContain('min-h-[72px]');
    cleanup();
    await open('learning');
    const setting = screen.getByLabelText(t.learning.dailyGoal).closest('div[class*="min-h-"]');
    expect(setting?.className).toContain('min-h-[72px]');
    expect(setting?.className).toContain('border-b');
  });

  it('se déconnecte depuis l’accueil : ferme la session et renvoie à l’accueil du site', async () => {
    logoutApi.mockResolvedValue(undefined);
    await open();
    fireEvent.click(screen.getByRole('button', { name: t.signOut }));
    await waitFor(() => expect(logoutApi).toHaveBeenCalled());
    expect(setSession).toHaveBeenCalledWith(null);
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('garde la navigation du bas dans une rubrique', async () => {
    await open('data');
    expect(screen.getByRole('navigation', { name: fr.nav.label })).toBeTruthy();
  });

  it('applique le thème du compte dès le chargement', async () => {
    getMe.mockResolvedValue({ ...me, theme: 'DARK' });
    await open('appearance');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(window.localStorage.getItem('ns-theme')).toBe('dark');
  });

  it('change le thème tout de suite et l’enregistre sur le compte', async () => {
    await open('appearance');
    fireEvent.click(screen.getByRole('button', { name: fr.theme.dark }));
    expect(document.documentElement.dataset['theme']).toBe('dark');
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { theme: 'DARK' }));
  });

  it('enregistre l’objectif quotidien et l’accent', async () => {
    await open('learning');
    fireEvent.change(screen.getByLabelText(t.learning.dailyGoal), { target: { value: '30' } });
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { dailyGoalMin: 30 }));
    fireEvent.change(screen.getByLabelText(t.learning.accent), { target: { value: 'en-GB' } });
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { preferredAccent: 'en-GB' }));
  });

  it('active le rappel à 19:00, puis change l’heure', async () => {
    await open('notifications');
    fireEvent.click(screen.getByRole('switch', { name: t.reminders.reminder }));
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { reminderTime: '19:00' }));
    fireEvent.change(await screen.findByLabelText(t.reminders.reminderTime), {
      target: { value: '07:30' },
    });
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { reminderTime: '07:30' }));
  });

  it('désactive le rappel', async () => {
    getMe.mockResolvedValue({ ...me, reminderTime: '19:00' });
    await open('notifications');
    fireEvent.click(screen.getByRole('switch', { name: t.reminders.reminder }));
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { reminderTime: null }));
  });

  it('active les rappels sur ce téléphone depuis le réglage', async () => {
    await open('notifications');
    const toggle = screen.getByRole('switch', { name: fr.push.label });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(toggle);
    expect(enable).toHaveBeenCalledTimes(1);
  });

  it('désactive les rappels sur ce téléphone quand ils sont actifs', async () => {
    push.status = 'on';
    await open('notifications');
    const toggle = screen.getByRole('switch', { name: fr.push.label });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle);
    expect(disable).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['blocked', fr.push.blocked],
    ['unsupported', fr.push.unsupported],
    ['unconfigured', fr.push.unconfigured],
  ] as const)('grise le réglage et dit pourquoi quand l’état est %s', async (status, text) => {
    push.status = status;
    await open('notifications');
    expect(
      (screen.getByRole('switch', { name: fr.push.label }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('grise le réglage pendant la demande et signale un échec', async () => {
    push = { status: 'off', busy: true, failed: true };
    await open('notifications');
    expect(
      (screen.getByRole('switch', { name: fr.push.label }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText(fr.push.failed)).toBeTruthy();
  });

  it('enregistre le fond de conversation choisi', async () => {
    await open('appearance');
    fireEvent.click(screen.getByRole('button', { name: fr.chatBackground.names.GRID }));
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { chatBackground: 'GRID' }));
  });

  it('active l’économie de données', async () => {
    await open('data');
    fireEvent.click(screen.getByRole('switch', { name: t.data.saver }));
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { dataSaver: true }));
  });

  it('met en pause pour une semaine, laisse choisir la reprise, puis lève la pause', async () => {
    await open('notifications');
    fireEvent.click(screen.getByRole('switch', { name: t.reminders.pause }));
    await waitFor(() => expect(patchMe).toHaveBeenCalledTimes(1));
    const until = new Date(patchMe.mock.calls[0]?.[1].pausedUntil).getTime() - Date.now();
    expect(Math.round(until / 86_400_000)).toBe(7);

    fireEvent.change(await screen.findByLabelText(t.reminders.pauseUntil), {
      target: { value: '2999-01-02' },
    });
    await waitFor(() => expect(patchMe).toHaveBeenCalledTimes(2));
    expect(new Date(patchMe.mock.calls[1]?.[1].pausedUntil).getFullYear()).toBe(2999);

    fireEvent.click(screen.getByRole('switch', { name: t.reminders.pause }));
    await waitFor(() => expect(patchMe).toHaveBeenLastCalledWith('tok', { pausedUntil: null }));
  });

  it('une pause déjà terminée compte comme désactivée', async () => {
    getMe.mockResolvedValue({ ...me, pausedUntil: '2020-01-01T00:00:00.000Z' });
    await open('notifications');
    expect(
      screen.getByRole('switch', { name: t.reminders.pause }).getAttribute('aria-checked'),
    ).toBe('false');
  });

  it('remet l’ancienne valeur et prévient quand l’enregistrement échoue', async () => {
    patchMe.mockRejectedValue(new Error('500'));
    await open('data');
    fireEvent.click(screen.getByRole('switch', { name: t.data.saver }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.errors.save);
    expect(screen.getByRole('switch', { name: t.data.saver }).getAttribute('aria-checked')).toBe(
      'false',
    );
  });

  it('prévient quand les réglages ne se chargent pas', async () => {
    getMe.mockRejectedValue(new Error('500'));
    render(<ProfileScreen />);
    expect((await screen.findByRole('alert')).textContent).toBe(t.errors.load);
  });

  it('garde un objectif atypique dans la liste', async () => {
    getMe.mockResolvedValue({ ...me, dailyGoalMin: 25 });
    await open('learning');
    expect((screen.getByLabelText(t.learning.dailyGoal) as HTMLSelectElement).value).toBe('25');
  });

  describe('export et suppression', () => {
    const createObjectURL = vi.fn(() => 'blob:export');
    const revokeObjectURL = vi.fn();
    beforeEach(() => {
      Object.assign(URL, { createObjectURL, revokeObjectURL });
      exportMe.mockResolvedValue(new Blob(['{}']));
      deleteMe.mockResolvedValue(undefined);
    });

    it('télécharge le fichier d’export', async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      await open('data');
      fireEvent.click(screen.getByRole('button', { name: t.data.export }));
      await waitFor(() => expect(click).toHaveBeenCalled());
      expect(exportMe).toHaveBeenCalledWith('tok');
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:export');
      click.mockRestore();
    });

    it('prévient quand l’export échoue', async () => {
      exportMe.mockRejectedValue(new Error('500'));
      await open('data');
      fireEvent.click(screen.getByRole('button', { name: t.data.export }));
      expect((await screen.findByRole('alert')).textContent).toBe(t.errors.export);
    });

    it('demande confirmation, supprime, ferme la session et renvoie à l’accueil', async () => {
      await open('data');
      fireEvent.click(screen.getByRole('button', { name: t.data.delete }));
      expect(deleteMe).not.toHaveBeenCalled();
      fireEvent.click(await screen.findByRole('button', { name: t.deleteDialog.confirm }));
      await waitFor(() => expect(deleteMe).toHaveBeenCalledWith('tok'));
      expect(setSession).toHaveBeenCalledWith(null);
      expect(replace).toHaveBeenCalledWith('/');
    });

    it('garder le compte referme la confirmation sans rien supprimer', async () => {
      await open('data');
      fireEvent.click(screen.getByRole('button', { name: t.data.delete }));
      fireEvent.click(await screen.findByRole('button', { name: t.deleteDialog.cancel }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(deleteMe).not.toHaveBeenCalled();
    });

    it('garde la session et prévient quand la suppression échoue', async () => {
      deleteMe.mockRejectedValue(new Error('500'));
      await open('data');
      fireEvent.click(screen.getByRole('button', { name: t.data.delete }));
      fireEvent.click(await screen.findByRole('button', { name: t.deleteDialog.confirm }));
      await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(t.errors.delete));
      expect(setSession).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
    });
  });
});

describe('ProfileScreen : Mon compte', () => {
  it('enregistre le prénom modifié et l’affiche', async () => {
    await open('account');
    fireEvent.change(screen.getByLabelText(t.account.firstName), { target: { value: 'Fatou' } });
    fireEvent.click(screen.getByRole('button', { name: t.account.save }));
    await waitFor(() => expect(patchMe).toHaveBeenCalledWith('tok', { firstName: 'Fatou' }));
  });
});

describe('ProfileScreen, accords (NS-071)', () => {
  const voice = () => screen.getByRole('switch', { name: t.data.voice });
  const photo = () => screen.getByRole('switch', { name: t.data.photo });
  const state = (el: HTMLElement) => [el.getAttribute('aria-checked'), el.hasAttribute('disabled')];
  const loaded = () => waitFor(() => expect(state(voice())[1]).toBe(false));

  it('montre les accords du compte', async () => {
    await open('data');
    await loaded();
    expect(state(voice())).toEqual(['true', false]);
    expect(state(photo())).toEqual(['false', false]);
  });

  it('retire et redonne un accord, et oublie le refus gardé sur l’appareil', async () => {
    window.localStorage.setItem('ns.photo-consent-declined', 'u');
    await open('data');
    await loaded();
    fireEvent.click(voice());
    await waitFor(() => expect(setVoiceConsent).toHaveBeenCalledWith('tok', false));
    expect(state(voice())[0]).toBe('false');
    await waitFor(() => expect(state(photo())[1]).toBe(false));
    fireEvent.click(photo());
    await waitFor(() => expect(setPhotoConsent).toHaveBeenCalledWith('tok', true));
    expect(window.localStorage.getItem('ns.photo-consent-declined')).toBeNull();
  });

  it('remet l’interrupteur et prévient quand l’enregistrement échoue', async () => {
    setVoiceConsent.mockRejectedValue(new Error('500'));
    await open('data');
    await loaded();
    fireEvent.click(voice());
    expect((await screen.findByRole('alert')).textContent).toBe(t.errors.save);
    expect(state(voice())[0]).toBe('true');
  });

  it('grise la lecture des photos pour une personne mineure', async () => {
    getPhotoConsent.mockResolvedValue(null);
    await open('data');
    await loaded();
    expect(state(photo())).toEqual(['false', true]);
    expect(screen.getByText(t.data.photoMinor)).toBeTruthy();
  });

  it('prévient et laisse grisé quand l’accord ne se lit pas', async () => {
    getVoiceConsent.mockRejectedValue(new Error('500'));
    await open('data');
    expect((await screen.findByRole('alert')).textContent).toBe(t.errors.load);
    expect(state(voice())[1]).toBe(true);
  });
});
