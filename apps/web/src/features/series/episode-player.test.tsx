import type { Episode } from '@newstart/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { EPISODES } from './episodes';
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
    const stage = screen.getByTestId('cafe-stage');
    expect(stage.textContent).toContain(cafe.lines[0]?.fr);
    expect(stage.querySelectorAll('[data-head]')).toHaveLength(2);
    click(t.play);
    expect(screen.getByRole('button', { name: t.pause })).toBeTruthy();
  });

  it("garde l'écran habituel pour un épisode sans décor", () => {
    setup();
    expect(screen.queryByTestId('cafe-stage')).toBeNull();
  });
});
