import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { needsTwoFactor, TwoFactorGate, TwoFactorSetup } from './two-factor';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));

const t = fr.adminShell.security;
const calls: { url: string; body: string | undefined }[] = [];
const reply = (...answers: { status?: number; json?: object }[]) =>
  vi.stubGlobal('fetch', (url: string, init?: { body?: string }) => {
    calls.push({ url, body: init?.body });
    const { status = 200, json } = answers.shift() ?? {};
    return Promise.resolve(
      status === 204 ? new Response(null, { status }) : Response.json(json ?? null, { status }),
    );
  });
const type = (label: string, code: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: code } });

afterEach(() => {
  cleanup();
  calls.length = 0;
  vi.unstubAllGlobals();
});

it('demande un code seulement quand il est réglé et pas passé, ou exigé', () => {
  expect(needsTwoFactor({})).toBe(false);
  expect(needsTwoFactor({ enabled: true, verified: true })).toBe(false);
  expect(needsTwoFactor({ enabled: true, verified: false })).toBe(true);
  expect(needsTwoFactor({ enabled: false, required: true })).toBe(true);
  expect(needsTwoFactor({ enabled: false, required: false })).toBe(false);
});

it('la porte envoie le code et rouvre la console', async () => {
  const onDone = vi.fn();
  reply({ status: 204 });
  render(<TwoFactorGate status={{ enabled: true, verified: false }} onDone={onDone} />);
  const button = screen.getByRole('button', { name: t.verify });
  expect((button as HTMLButtonElement).disabled).toBe(true);
  type(t.codeLabel, '12ab3456789');
  fireEvent.click(button);
  await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  expect(calls[0]).toEqual({ url: '/api/admin/security/verify', body: '{"code":"123456"}' });
});

it('la porte explique un mauvais code et un blocage', async () => {
  reply(
    { status: 400, json: { code: 'TWO_FACTOR_INVALID' } },
    { status: 429, json: { code: 'TWO_FACTOR_LOCKED' } },
  );
  render(<TwoFactorGate status={{ enabled: true, verified: false }} onDone={vi.fn()} />);
  type(t.codeLabel, '111111');
  fireEvent.click(screen.getByRole('button', { name: t.verify }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.errors.TWO_FACTOR_INVALID);
  type(t.codeLabel, '222222');
  fireEvent.click(screen.getByRole('button', { name: t.verify }));
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe(t.errors.TWO_FACTOR_LOCKED),
  );
});

it('le réglage montre la clé puis confirme avec un premier code', async () => {
  const onChange = vi.fn();
  reply({ json: { secret: 'ABCDEF', otpauthUrl: 'otpauth://totp/x' } }, { status: 204 });
  render(<TwoFactorSetup onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: t.activate }));
  expect(await screen.findByText('ABCDEF')).toBeDefined();
  expect(screen.getByRole('link', { name: t.openApp }).getAttribute('href')).toBe(
    'otpauth://totp/x',
  );
  type(t.firstCode, '654321');
  fireEvent.click(screen.getByRole('button', { name: t.confirm }));
  await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(calls[1]?.url).toBe('/api/admin/security/confirm');
});

it('le réglage dit quand le serveur n’est pas configuré', async () => {
  reply({ status: 503, json: { code: 'TWO_FACTOR_UNAVAILABLE' } });
  render(<TwoFactorSetup onChange={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: t.activate }));
  expect((await screen.findByRole('alert')).textContent).toBe(t.errors.TWO_FACTOR_UNAVAILABLE);
});

it('retire la double authentification avec un code', async () => {
  const onChange = vi.fn();
  reply({ status: 204 });
  render(<TwoFactorSetup enabled onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: t.remove }));
  type(t.codeLabel, '123456');
  fireEvent.click(screen.getByRole('button', { name: t.remove }));
  await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(calls[0]?.url).toBe('/api/admin/security/disable');
});

it('rend « session » sans appeler l’API quand la session a disparu', async () => {
  const { postAdmin } = await import('./stats-api');
  const session = await import('../../shared/auth/session');
  vi.spyOn(session, 'ensureSession').mockResolvedValueOnce(null);
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  expect(await postAdmin('security/verify', { code: '123456' })).toEqual({
    data: null,
    error: 'session',
  });
  expect(fetchMock).not.toHaveBeenCalled();
});
