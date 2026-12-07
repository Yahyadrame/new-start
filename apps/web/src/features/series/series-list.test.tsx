import type { Episode } from '@newstart/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { markLocal } from './episode-local';
import { EPISODES } from './episodes';

const ensureSession = vi.fn(async (): Promise<unknown> => null);
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
const fetchSeries = vi.fn();
vi.mock('./series-api', () => ({ fetchSeries }));
const { SeriesList } = await import('./series-list');

const first = EPISODES[0] as Episode;

afterEach(cleanup);

describe('SeriesList', () => {
  it('liste les 7 épisodes avec leur jour, leur titre et leur phrase', () => {
    render(<SeriesList />);
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByRole('heading', { level: 3, name: first.title })).toBeTruthy();
    expect(screen.getByText(first.summary)).toBeTruthy();
    expect(screen.getByText(fr.series.day.replace('{n}', '7'))).toBeTruthy();
  });

  it('mène chaque épisode à sa page avec un bouton « Lire » nommé', () => {
    render(<SeriesList />);
    const link = screen.getByRole('link', {
      name: fr.series.readLabel.replace('{title}', first.title),
    });
    expect(link.getAttribute('href')).toBe('/series/s1e01');
    expect(link.textContent).toBe(fr.series.read);
  });

  it('donne à chaque épisode son propre dessin, caché des lecteurs d’écran', () => {
    const { container } = render(<SeriesList />);
    const drawings = [...container.querySelectorAll('svg')];
    expect(drawings.every((svg) => svg.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(new Set(drawings.map((svg) => svg.innerHTML)).size).toBe(7);
  });

  it('marque l’épisode terminé et ferme celui qui n’est pas ouvert', async () => {
    ensureSession.mockResolvedValueOnce({ accessToken: 'jeton' });
    fetchSeries.mockResolvedValue({ s1e01: 'done', s1e02: 'locked' });
    render(<SeriesList />);
    expect(await screen.findByText(fr.series.done)).toBeTruthy();
    const second = EPISODES[1] as Episode;
    const locked = screen.getByRole('button', {
      name: fr.series.lockedLabel.replace('{title}', second.title),
    });
    expect(locked.hasAttribute('disabled')).toBe(true);
    expect(screen.getAllByRole('link')).toHaveLength(6);
  });

  it('dit « En cours » d’un épisode commencé, pas d’un épisode terminé', async () => {
    markLocal('s1e01', 'started');
    markLocal('s1e02', 'started');
    ensureSession.mockResolvedValueOnce({ accessToken: 'jeton' });
    fetchSeries.mockResolvedValue({ s1e01: 'done', s1e02: 'available' });
    render(<SeriesList />);
    expect(await screen.findByText(fr.series.done)).toBeTruthy();
    expect(screen.getAllByText(fr.series.inProgress)).toHaveLength(1);
    localStorage.clear();
  });
});
