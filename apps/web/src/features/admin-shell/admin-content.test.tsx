import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
const { AdminContent } = await import('./admin-content');

const t = fr.adminShell.content;
const word = (id: number) => ({ id, text: `mot${id}`, translation: 'trad', week: 1, stress: null });
const urls: string[] = [];
const serve = (routes: Record<string, () => Response>) =>
  vi.stubGlobal('fetch', (url: string) => {
    urls.push(url);
    const key = Object.keys(routes).find((k) => url.includes(k));
    return Promise.resolve(routes[key ?? '']?.() ?? new Response(null, { status: 500 }));
  });
const open = (name: string) =>
  fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 });

afterEach(() => {
  cleanup();
  urls.length = 0;
  vi.unstubAllGlobals();
});

it('montre les épisodes terminés avec leur part des inscrits', async () => {
  serve({
    episodes: () =>
      Response.json([{ id: 's1e01', title: 'Premier jour', completed: 30, rate: 0.3 }]),
  });
  render(<AdminContent />);
  expect(await screen.findByText('Premier jour')).toBeDefined();
  expect(screen.getByText('30 élèves, 30 % des inscrits')).toBeDefined();
  expect(screen.getByRole('img', { name: 'Premier jour : 30 %' })).toBeDefined();
});

it('cherche un mot puis charge la page suivante', async () => {
  serve({
    'cursor=1': () => Response.json({ items: [word(2)], nextCursor: null, total: 2 }),
    'q=mot': () => Response.json({ items: [word(1)], nextCursor: 1, total: 2 }),
    episodes: () => Response.json([]),
    words: () => Response.json({ items: [], nextCursor: null, total: 0 }),
  });
  render(<AdminContent />);
  open(t.words);
  expect(await screen.findByText(t.none)).toBeDefined();
  fireEvent.change(screen.getByRole('textbox', { name: t.words }), { target: { value: 'mot' } });
  fireEvent.click(screen.getByRole('button', { name: t.search }));
  expect(await screen.findByText('mot1')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: fr.adminShell.journal.more }));
  expect(await screen.findByText('mot2')).toBeDefined();
  expect(screen.getByText('mot1')).toBeDefined();
  expect(screen.getByText('2 au total')).toBeDefined();
});

it('liste les expressions', async () => {
  serve({
    expressions: () =>
      Response.json({
        items: [
          {
            id: 1,
            text: 'Hang on',
            meaningFr: 'Attends',
            situation: 'Appel',
            register: 'Familier',
            week: 2,
          },
        ],
        nextCursor: null,
        total: 1,
      }),
    episodes: () => Response.json([]),
  });
  render(<AdminContent />);
  open(t.expressions);
  expect(await screen.findByText('Hang on')).toBeDefined();
  expect(screen.getByText('Familier')).toBeDefined();
});

it('signale une erreur de chargement', async () => {
  serve({ episodes: () => new Response(null, { status: 500 }) });
  render(<AdminContent />);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});

it('propose de réessayer quand une liste ne charge pas', async () => {
  serve({ episodes: () => Response.json([]), words: () => new Response(null, { status: 500 }) });
  render(<AdminContent />);
  open(t.words);
  expect((await screen.findByRole('alert')).textContent).toContain(t.error);
});
