import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TodayEpisode } from './today-episode';

const statuses = vi.hoisted(() => ({ current: {} as Record<string, string> }));
vi.mock('../../shared/auth/session', () => ({
  ensureSession: () => Promise.resolve({ accessToken: 'jeton' }),
}));
vi.mock('./series-api', () => ({ fetchSeries: () => Promise.resolve(statuses.current) }));
afterEach(cleanup);

describe('TodayEpisode', () => {
  it('propose le premier épisode ouvert', async () => {
    statuses.current = { s1e01: 'done', s1e02: 'available' };
    render(<TodayEpisode />);
    expect((await screen.findByRole('link')).getAttribute('href')).toBe('/series/s1e02');
  });

  it('ne montre rien quand tout est fini', async () => {
    statuses.current = { s1e01: 'done' };
    const { container } = render(<TodayEpisode />);
    await Promise.resolve();
    expect(container.innerHTML).toBe('');
  });
});
