import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
const { AdminAgents } = await import('./admin-agents');

const t = fr.adminShell.agents;
const overview = {
  agents: [
    {
      slug: 'jade',
      name: 'Jade',
      initials: 'JA',
      category: 'Quotidien',
      level: 'B1',
      isActive: true,
      isPremium: false,
      conversations: 30,
    },
    {
      slug: 'sam',
      name: 'Sam',
      initials: 'SA',
      category: 'Pro',
      level: 'B2',
      isActive: false,
      isPremium: true,
      conversations: 10,
    },
  ],
  topics: [{ slug: 'love', nameFr: 'Amour', adultOnly: true, agents: 8 }],
  totalConversations: 40,
};

const calls: { url: string; method?: string | undefined; body?: string | undefined }[] = [];
const serve = (patchStatus = 204, listStatus = 200) =>
  vi.stubGlobal('fetch', (url: string, init?: { method?: string; body?: string }) => {
    calls.push({ url, method: init?.method, body: init?.body });
    if (init?.method === 'PATCH')
      return Promise.resolve(new Response(null, { status: patchStatus }));
    return Promise.resolve(
      listStatus === 200 ? Response.json(overview) : new Response(null, { status: listStatus }),
    );
  });

afterEach(() => {
  cleanup();
  calls.length = 0;
  vi.unstubAllGlobals();
});

it('montre les contacts avec leur part de conversations et les thèmes', async () => {
  serve();
  render(<AdminAgents />);
  expect(await screen.findByText('Jade')).toBeDefined();
  expect(screen.getByText('75 %')).toBeDefined();
  expect(screen.getByText('25 %')).toBeDefined();
  expect(screen.getByText(t.premium)).toBeDefined();
  expect(screen.getByText('Amour')).toBeDefined();
  expect(screen.getByText(t.adult)).toBeDefined();
});

it('coupe un contact avec son interrupteur', async () => {
  serve();
  render(<AdminAgents />);
  fireEvent.click(await screen.findByRole('switch', { name: `${t.disable} Jade` }));
  expect(await screen.findByRole('switch', { name: `${t.enable} Jade` })).toBeDefined();
  expect(calls.at(-1)).toMatchObject({
    url: '/api/admin/agents/jade',
    method: 'PATCH',
    body: JSON.stringify({ isActive: false }),
  });
});

it('garde l’ancien état et prévient quand le changement échoue', async () => {
  serve(500);
  render(<AdminAgents />);
  fireEvent.click(await screen.findByRole('switch', { name: `${t.enable} Sam` }));
  expect((await screen.findByRole('alert')).textContent).toContain('Sam');
  expect(screen.getByRole('switch', { name: `${t.enable} Sam` })).toBeDefined();
});

it('propose de réessayer quand la liste ne charge pas', async () => {
  serve(204, 500);
  render(<AdminAgents />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});
