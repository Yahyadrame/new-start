import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../i18n/fr.json';
import { usePhotoConsent } from './use-photo-consent';

const api = vi.hoisted(() => ({
  getPhotoConsent: vi.fn(),
  setPhotoConsent: vi.fn(),
  PHOTO_DECLINED_KEY: 'ns.photo-consent-declined',
}));
vi.mock('../voice-consent/voice-consent-api', () => api);
const getSession = vi.hoisted(() => vi.fn());
vi.mock('../auth/session', () => ({ getSession }));
const signIn = (id: string) => getSession.mockReturnValue({ user: { id } });

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  api.getPhotoConsent.mockResolvedValue(false);
  api.setPhotoConsent.mockResolvedValue(undefined);
  signIn('u1');
});
afterEach(cleanup);
const t = fr.conversation.photoConsent;

let ask: () => Promise<void>;
function Host() {
  const consent = usePhotoConsent(() => 'tok');
  ask = consent.ask;
  return <>{consent.dialog}</>;
}
/** Demande, et dit si l'envoi peut partir. */
const begin = async () => {
  const state = { done: false };
  await act(async () => {
    void ask().then(() => (state.done = true));
  });
  return state;
};
const press = async (name: string) => {
  await act(async () => void fireEvent.click(screen.getByRole('button', { name })));
};

describe('usePhotoConsent', () => {
  it('laisse partir la photo sans rien demander quand l’accord est déjà donné', async () => {
    api.getPhotoConsent.mockResolvedValue(true);
    render(<Host />);
    expect((await begin()).done).toBe(true);
    expect((await begin()).done).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.getPhotoConsent).toHaveBeenCalledTimes(1);
  });

  it('ne demande rien quand la lecture n’est pas proposée', async () => {
    api.getPhotoConsent.mockResolvedValue(null);
    render(<Host />);
    expect((await begin()).done).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.setPhotoConsent).not.toHaveBeenCalled();
  });

  it('explique, attend le choix, puis enregistre l’accord', async () => {
    render(<Host />);
    const send = await begin();
    expect(screen.getByRole('dialog', { name: t.title })).toBeTruthy();
    expect(screen.getByText(t.body)).toBeTruthy();
    expect(send.done).toBe(false);
    await press(t.accept);
    expect(api.setPhotoConsent).toHaveBeenCalledWith('tok', true);
    expect(send.done).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('retient le refus sur l’appareil et ne redemande plus', async () => {
    const first = render(<Host />);
    const send = await begin();
    await press(t.decline);
    expect(send.done).toBe(true);
    expect(localStorage.getItem('ns.photo-consent-declined')).toBe('u1');
    expect(api.setPhotoConsent).not.toHaveBeenCalled();
    first.unmount();
    render(<Host />);
    expect((await begin()).done).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.getPhotoConsent).toHaveBeenCalledTimes(1);
  });

  it('ne transmet pas ce refus à un autre compte sur le même appareil', async () => {
    const first = render(<Host />);
    await begin();
    await press(t.decline);
    first.unmount();
    // La session a expiré sans déconnexion : le refus est toujours là, il n'est pas à ce compte.
    signIn('u2');
    render(<Host />);
    expect((await begin()).done).toBe(false);
    expect(screen.getByRole('dialog', { name: t.title })).toBeTruthy();
  });

  it('envoie sans rien retenir quand la fenêtre est fermée, et redemandera', async () => {
    render(<Host />);
    const send = await begin();
    await press('Fermer');
    expect(send.done).toBe(true);
    expect(localStorage.getItem('ns.photo-consent-declined')).toBeNull();
    expect(api.setPhotoConsent).not.toHaveBeenCalled();
    await begin();
    expect(screen.getByRole('dialog', { name: t.title })).toBeTruthy();
  });

  it('laisse partir la photo quand l’accord ne se lit pas', async () => {
    api.getPhotoConsent.mockRejectedValue(new Error('lecture'));
    render(<Host />);
    expect((await begin()).done).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    await begin();
    expect(api.getPhotoConsent).toHaveBeenCalledTimes(2);
  });

  it('laisse partir la photo quand l’accord ne s’enregistre pas', async () => {
    api.setPhotoConsent.mockRejectedValue(new Error('écriture'));
    render(<Host />);
    const send = await begin();
    await press(t.accept);
    expect(send.done).toBe(true);
  });

  it('laisse partir la photo quand l’écran se ferme sans réponse', async () => {
    const shown = render(<Host />);
    const send = await begin();
    await act(async () => shown.unmount());
    expect(send.done).toBe(true);
    expect(localStorage.getItem('ns.photo-consent-declined')).toBeNull();
  });

  it('n’ouvre qu’une question pour deux photos parties à la suite, sans en perdre', async () => {
    render(<Host />);
    const first = await begin();
    const second = await begin();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    await press(t.accept);
    expect([first.done, second.done]).toEqual([true, true]);
    expect(api.getPhotoConsent).toHaveBeenCalledTimes(1);
  });
});
