import type { Episode } from '@newstart/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { EPISODES } from './episodes';

const replace = vi.fn();
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const ensureSession = vi.fn();
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./finish-episode', () => ({ FinishEpisode: () => null }));
const { EpisodeScreen } = await import('./episode-screen');

const episode = EPISODES[0] as Episode;
const line = episode.lines[0] as Episode['lines'][number];
const expression = episode.expressions[0] as Episode['expressions'][number];
const me = (body: unknown, ok = true) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok, json: async () => body })),
  );

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('EpisodeScreen', () => {
  it('montre le titre, chaque réplique en anglais et en français, les expressions et le teaser', async () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(episode.title);
    expect(screen.getByText(line.en)).toBeTruthy();
    expect(screen.getByText(line.fr).getAttribute('lang')).toBeNull();
    expect(screen.getByText(line.en).getAttribute('lang')).toBe('en');
    expect(screen.getByText(expression.tip)).toBeTruthy();
    expect(screen.getByText(episode.teaser)).toBeTruthy();
    expect(screen.getByRole('link', { name: fr.series.back }).getAttribute('href')).toBe(
      '/play?tab=series',
    );
  });

  it('remplace [prénom] par le prénom du compte', async () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    expect(await screen.findByText("I'm Awa. Nice to meet you too.")).toBeTruthy();
    expect(document.body.textContent).not.toContain('[prénom]');
  });

  it('garde un texte lisible si le profil ne répond pas', () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({}, false);
    render(<EpisodeScreen episode={episode} />);
    expect(document.body.textContent).not.toContain('[prénom]');
    expect(screen.getByText(`I'm ${fr.series.yourName}. Nice to meet you too.`)).toBeTruthy();
  });

  it('renvoie à l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<EpisodeScreen episode={episode} />);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
  });
});
