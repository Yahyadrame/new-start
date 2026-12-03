import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

afterEach(cleanup);
vi.mock('next/navigation', () => ({
  usePathname: () => '/play',
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('../../shared/auth/session', () => ({ ensureSession: () => new Promise(() => {}) }));
const { default: Page } = await import('./page');

const selected = () => screen.getByRole('tab', { selected: true, name: /Jeux|Série/ }).textContent;
const renderPage = async (tab?: string) =>
  render(await Page({ searchParams: Promise.resolve(tab ? { tab } : {}) }));

describe('/play', () => {
  it('affiche « Jouer » avec l’onglet Jeux ouvert', async () => {
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(fr.play.title);
    expect(selected()).toBe(fr.play.games);
  });

  it('ouvre l’onglet Série avec ?tab=series', async () => {
    await renderPage('series');
    expect(selected()).toBe(fr.play.series);
    expect(screen.getAllByRole('link', { name: /^Lire/ })).toHaveLength(7);
  });

  it('retombe sur Jeux pour un onglet inconnu', async () => {
    await renderPage('autre');
    expect(selected()).toBe(fr.play.games);
  });
});
