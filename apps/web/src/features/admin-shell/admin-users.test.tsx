import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
// Le tiroir (Vaul) ne se mesure pas dans jsdom : on garde son contenu, sans animation.
vi.mock('@newstart/ui', async (importOriginal) => {
  const ui = await importOriginal<typeof import('@newstart/ui')>();
  return {
    ...ui,
    Sheet: ({ open, children }: { open: boolean; children: ReactNode }) =>
      open ? <>{children}</> : null,
    SheetContent: ({ children }: { children: ReactNode }) => <div role="dialog">{children}</div>,
    SheetTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  };
});
const { AdminUsers } = await import('./admin-users');

const t = fr.adminShell.users;
const user = (id: string, suspended = false) => ({
  id,
  contact: `${id}•••@gmail.com`,
  level: 'A2',
  lastActiveDay: '2026-12-16',
  createdAt: '2026-12-01T08:00:00Z',
  suspended,
});
const page = (items: object[], nextCursor: string | null = null) => ({
  items,
  nextCursor,
  total: 1248,
  suspended: 3,
});
const profile = {
  ...user('u1'),
  goal: 'WORK',
  locale: 'fr',
  countryCode: 'SN',
  ageBracket: '19-25',
  xp: 120,
  streakDays: 3,
  consents: { voice: true, photo: false, sms: false },
  paused: false,
  days: [{ day: '2026-12-16', messages: 4, games: 1, spokenSeconds: 0 }],
};

const urls: string[] = [];
const posts: string[] = [];
const serve = (routes: Record<string, () => Response>) =>
  vi.stubGlobal('fetch', (url: string, init?: { method?: string }) => {
    urls.push(url);
    if (init?.method === 'POST') posts.push(url);
    const key = Object.keys(routes).find((k) => url.includes(k));
    return Promise.resolve(routes[key ?? '']?.() ?? new Response(null, { status: 404 }));
  });

afterEach(() => {
  cleanup();
  urls.length = 0;
  posts.length = 0;
  vi.unstubAllGlobals();
});

it('liste les comptes masqués avec les trois chiffres', async () => {
  serve({
    'stats/overview': () =>
      Response.json({ users: 1248, activeDay: 5, activeWeek: 9, activeMonth: 612 }),
    'users?': () => Response.json(page([user('a'), user('b', true)])),
  });
  render(<AdminUsers />);
  expect(await screen.findByText('a•••@gmail.com')).toBeDefined();
  expect(await screen.findByText('612')).toBeDefined();
  expect(screen.getByText('1 248')).toBeDefined();
  expect(screen.getByText(t.stateSuspended)).toBeDefined();
  expect(screen.getByText(t.stateActive)).toBeDefined();
});

it('cherche un identifiant exact, puis efface la recherche', async () => {
  serve({
    'stats/overview': () => Response.json({ activeMonth: 1 }),
    'q=awa': () => Response.json(page([])),
    'users?': () => Response.json(page([user('a')])),
  });
  render(<AdminUsers />);
  await screen.findByText('a•••@gmail.com');
  fireEvent.change(screen.getByLabelText(t.searchLabel), { target: { value: 'awa@x.sn' } });
  fireEvent.click(screen.getByRole('button', { name: t.searchButton }));
  expect(await screen.findByText(t.noMatch)).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: t.clear }));
  expect(await screen.findByText('a•••@gmail.com')).toBeDefined();
});

it('ajoute la page suivante', async () => {
  serve({
    'stats/overview': () => Response.json({ activeMonth: 1 }),
    'cursor=c1': () => Response.json(page([user('b')])),
    'users?': () => Response.json(page([user('a')], 'c1')),
  });
  render(<AdminUsers />);
  fireEvent.click(await screen.findByRole('button', { name: fr.adminShell.journal.more }));
  expect(await screen.findByText('b•••@gmail.com')).toBeDefined();
  expect(screen.getByText('a•••@gmail.com')).toBeDefined();
});

it('renvoie vers les réglages quand la double authentification manque', async () => {
  serve({
    'stats/overview': () => Response.json({}),
    'users?': () => Response.json({ code: 'TWO_FACTOR_SETUP' }, { status: 403 }),
  });
  render(<AdminUsers />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.setup);
  expect(screen.getByRole('link', { name: t.setupLink }).getAttribute('href')).toBe(
    '/admin/settings',
  );
});

it('propose de réessayer quand la liste ne charge pas', async () => {
  serve({
    'stats/overview': () => new Response(null, { status: 500 }),
    'users?': () => new Response(null, { status: 500 }),
  });
  render(<AdminUsers />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});

it('ouvre la fiche et suspend le compte après confirmation', async () => {
  serve({
    'stats/overview': () => Response.json({ activeMonth: 1 }),
    suspend: () => new Response(null, { status: 204 }),
    'users/u1': () => Response.json(profile),
    'users?': () => Response.json(page([user('u1')])),
  });
  render(<AdminUsers />);
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(t.open) }));
  const dialog = await screen.findByRole('dialog');
  expect(await within(dialog).findByText('Travail')).toBeDefined();
  expect(within(dialog).getByText('1 / 30')).toBeDefined();
  fireEvent.click(within(dialog).getByRole('button', { name: t.sheet.suspend }));
  fireEvent.click(within(dialog).getByRole('button', { name: t.sheet.confirm }));
  expect(await within(dialog).findByRole('button', { name: t.sheet.reactivate })).toBeDefined();
  expect(posts).toEqual(['/api/admin/users/u1/suspend']);
});

it('dit quand la fiche ou le changement échoue', async () => {
  serve({
    'stats/overview': () => Response.json({}),
    suspend: () => new Response(null, { status: 409 }),
    'users/bad': () => new Response(null, { status: 500 }),
    'users/u1': () => Response.json(profile),
    'users?': () => Response.json(page([user('u1'), user('bad')])),
  });
  render(<AdminUsers />);
  const buttons = await screen.findAllByRole('button', { name: new RegExp(t.open) });
  fireEvent.click(buttons[1] as HTMLElement);
  // On attend le message : la boîte s'ouvre avant que la lecture de la fiche n'ait échoué.
  expect(await within(await screen.findByRole('dialog')).findByText(t.sheet.error)).toBeDefined();
  fireEvent.click(buttons[0] as HTMLElement);
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(await within(dialog).findByRole('button', { name: t.sheet.suspend }));
  fireEvent.click(within(dialog).getByRole('button', { name: t.sheet.confirm }));
  expect(await within(dialog).findByText(t.sheet.changeFailed)).toBeDefined();
});
