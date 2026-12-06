import type { Episode } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { EPISODES } from './episodes';

// Voix du téléphone : aucune réplique enregistrée ici.
vi.mock('./audio-manifest.json', () => ({ default: {} }));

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
  const tab = (name: string) => screen.getByRole('tab', { name });
  // Radix active un onglet au `mousedown`, pas au clic.
  const open = (name: string) => fireEvent.mouseDown(tab(name), { button: 0 });
  const t = fr.series;
  // La réplique 1 ne porte pas le prénom : on avance jusqu'à celle qui le porte.
  const goToNameLine = () => {
    const index = episode.lines.findIndex((l) => l.en.includes('[prénom]'));
    for (let i = 0; i < index; i++)
      fireEvent.click(screen.getByRole('button', { name: t.player.next }));
  };

  it('ouvre « Regarder » sur la première réplique', () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(episode.title);
    expect(tab(t.steps.watch).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(line.en).getAttribute('lang')).toBe('en');
    expect(screen.queryByText(expression.tip)).toBeNull();
    expect(screen.queryByText(episode.teaser)).toBeNull();
    expect(screen.getByRole('link', { name: t.back }).getAttribute('href')).toBe(
      '/play?tab=series',
    );
  });

  it('prépare les répliques au prénom avec le jeton', async () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    await vi.waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        `/api/episodes/${episode.id}/name-lines`,
        expect.objectContaining({ method: 'POST' }),
      ),
    );
  });

  it('montre les expressions dans « Décortiquer » et coupe le son', () => {
    const cancel = vi.fn();
    vi.stubGlobal('speechSynthesis', {
      speak: vi.fn(),
      cancel,
      getVoices: () => [],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('SpeechSynthesisUtterance', vi.fn());
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    fireEvent.click(screen.getByRole('button', { name: t.player.play }));
    cancel.mockClear();
    open(t.steps.breakdown);
    expect(screen.getByText(expression.en)).toBeTruthy();
    expect(screen.queryByText(expression.tip)).toBeNull();
    expect(screen.queryByText(line.en)).toBeNull();
    expect(cancel).toHaveBeenCalled();
  });

  it('ouvre « Répéter »', () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    open(t.steps.repeat);
    expect(screen.getByRole('button', { name: t.repeat.start })).toBeTruthy();
  });

  it('ouvre « Jouer », puis « Libre » avec leur ouverture', () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    open(t.steps.act);
    expect(screen.getByText(episode.roleplay.opening)).toBeTruthy();
    open(t.steps.free);
    expect(screen.getByText(episode.variant.opening)).toBeTruthy();
    expect(screen.queryByText(episode.roleplay.opening)).toBeNull();
  });

  it('remplace [prénom] par le prénom du compte', async () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({ firstName: 'Awa' });
    render(<EpisodeScreen episode={episode} />);
    goToNameLine();
    expect(await screen.findByText("I'm Awa. Nice to meet you too.")).toBeTruthy();
    expect(document.body.textContent).not.toContain('[prénom]');
  });

  it('garde un texte lisible si le profil ne répond pas', () => {
    ensureSession.mockResolvedValue({ accessToken: 'jeton' });
    me({}, false);
    render(<EpisodeScreen episode={episode} />);
    goToNameLine();
    expect(document.body.textContent).not.toContain('[prénom]');
    expect(screen.getByText(`I'm ${t.yourName}. Nice to meet you too.`)).toBeTruthy();
  });

  it('renvoie à l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<EpisodeScreen episode={episode} />);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
  });
});
