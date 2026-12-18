import type { Episode } from '@newstart/shared';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { EPISODES } from './episodes';
import { cameraShot, guestAt, hasVideoStage } from './video-stage';
import { EpisodePlayer } from './episode-player';

// Voix du téléphone : aucune réplique enregistrée ici.
vi.mock('./audio-manifest.json', () => ({ default: {} }));

const t = fr.series.player;
const episode = EPISODES[0] as Episode;
const total = episode.lines.length;
const first = episode.lines[0] as Episode['lines'][number];
const speak = vi.fn();

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const toEnd = () => episode.lines.forEach(() => click(t.next));
const setup = () => render(<EpisodePlayer episode={episode} name="Awa" />);
const voice = () =>
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [],
    speak,
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });

beforeEach(() => {
  voice();
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(public text: string) {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('EpisodePlayer', () => {
  it('affiche la réplique 1 en anglais et en français avec sa position', () => {
    setup();
    expect(screen.getByText(first.en).getAttribute('lang')).toBe('en');
    expect(screen.getByText(first.fr)).toBeTruthy();
    expect(screen.getByText(`1 sur ${total}`)).toBeTruthy();
  });

  it('le cycle des sous-titres masque le français puis tout', () => {
    setup();
    click('Sous-titres : EN+FR');
    expect(screen.queryByText(first.en)).toBeNull();
    expect(screen.queryByText(first.fr)).toBeNull();
    click('Sous-titres : Aucun');
    expect(screen.getByText(first.en)).toBeTruthy();
    expect(screen.queryByText(first.fr)).toBeNull();
    click('Sous-titres : EN');
    expect(screen.getByText(first.fr)).toBeTruthy();
  });

  it('remplace [prénom] à l’écran et dans la voix', () => {
    setup();
    const at = episode.lines.findIndex((l) => l.en.includes('[prénom]'));
    for (let i = 0; i < at; i++) click(t.next);
    const text = (episode.lines[at] as Episode['lines'][number]).en.replaceAll('[prénom]', 'Awa');
    expect(screen.getByText(text)).toBeTruthy();
    click(t.play);
    expect(speak.mock.calls[0]?.[0]).toMatchObject({ text });
    expect(screen.getByRole('button', { name: t.pause })).toBeTruthy();
  });

  it('la vitesse propose six valeurs, part à 0,75 et relit à la valeur choisie', () => {
    setup();
    const select = screen.getByRole('combobox', { name: t.speed }) as HTMLSelectElement;
    expect([...select.options].map((o) => o.text)).toEqual([
      '0,5×',
      '0,75×',
      '1×',
      '1,25×',
      '1,5×',
      '2×',
    ]);
    expect(select.value).toBe('0.75');
    click(t.play);
    fireEvent.change(select, { target: { value: '2' } });
    expect(speak.mock.lastCall?.[0]).toMatchObject({ text: first.en, rate: 2 });
  });

  it('ne montre le teaser qu’à la fin', () => {
    setup();
    const teaser = episode.teaser.replaceAll('[prénom]', 'Awa');
    expect(screen.queryByText(teaser)).toBeNull();
    toEnd();
    expect(screen.getByText(teaser)).toBeTruthy();
  });

  it('sans voix : message, Lecture et Revoir désactivés, Suivante marche', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    setup();
    expect(screen.getByText(t.noVoice)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.play })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: t.replay })).toHaveProperty('disabled', true);
    click(t.next);
    expect(screen.getByText(`2 sur ${total}`)).toBeTruthy();
  });

  it("montre le café en vidéo à l'épisode 2, avec les sous-titres sur l'image", () => {
    const cafe = EPISODES[1] as Episode;
    render(<EpisodePlayer episode={cafe} name="Awa" />);
    const stage = screen.getByTestId('video-stage');
    expect(stage.textContent).toContain(cafe.lines[0]?.fr);
    expect(stage.querySelectorAll('[data-head]')).toHaveLength(2);
    click(t.play);
    expect(screen.getByRole('button', { name: t.pause })).toBeTruthy();
  });

  it("garde l'écran habituel pour un épisode sans décor", () => {
    setup();
    expect(screen.queryByTestId('video-stage')).toBeNull();
  });

  it('en vidéo : la barre saute à une réplique et le plein écran se quitte', () => {
    render(<EpisodePlayer episode={EPISODES[1] as Episode} name="Awa" />);
    click('Réplique 4');
    expect(screen.getByRole('button', { name: 'Réplique 4' }).getAttribute('aria-current')).toBe(
      'step',
    );
    click(t.fullscreen);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: t.fullscreen })).toBeTruthy();
    click(t.fullscreen);
    click(t.exitFullscreen);
    expect(screen.getByText(`4 sur ${(EPISODES[1] as Episode).lines.length}`)).toBeTruthy();
  });
});

describe('cameraShot', () => {
  it('cadre la personne qui parle, élargit une fois sur trois et à la fin', () => {
    expect(cameraShot('toi', 0, false)).toEqual([275, 301, 1.42]);
    expect(cameraShot('sam', 1, false)).toEqual([715, 322, 1.42]);
    expect(cameraShot('sam', 2, false)).toEqual([480, 260, 1.12]);
    expect(cameraShot('toi', 0, true)).toEqual([480, 270, 1]);
  });
});

describe('décors de la série', () => {
  const lost = EPISODES[5] as Episode;

  it('dessine le café et la rue, pas les scènes dont il manque un visage', () => {
    expect(EPISODES.filter(hasVideoStage).map((e) => e.id)).toEqual(['s1e02', 's1e06']);
  });

  it('fait face à « toi » la dernière personne qui a parlé', () => {
    expect(guestAt(lost.lines, 0)).toBe('jade');
    expect(guestAt(lost.lines, 6)).toBe('jade');
    expect(guestAt(lost.lines, lost.lines.length - 1)).toBe('sam');
  });

  it('joue « Le sac perdu » dans la rue', () => {
    render(<EpisodePlayer episode={lost} name="Awa" />);
    expect(screen.getByTestId('video-stage').dataset.set).toBe('adventure');
  });
});

describe('le moment « À toi »', () => {
  it('arrête la vidéo sur la réplique marquée et repart après « Passer »', () => {
    const cafe = EPISODES[1] as Episode;
    const at = cafe.lines.findIndex((line) => line.practice);
    render(<EpisodePlayer episode={cafe} name="Awa" />);
    click(`Réplique ${at + 1}`);
    click(t.play);
    act(() => (speak.mock.lastCall?.[0] as { onend: () => void }).onend());
    expect(screen.getByRole('region', { name: fr.series.turn.title })).toBeTruthy();
    click(fr.series.turn.skip);
    expect(screen.queryByRole('region', { name: fr.series.turn.title })).toBeNull();
    expect(screen.getByText(`${at + 2} sur ${cafe.lines.length}`)).toBeTruthy();
  });
});
