import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TalkingCharacter } from './talking-character';
import { mouthAt, timeLine } from './visemes';

const reduced = vi.fn(() => false);
vi.mock('../motion/motion', () => ({ useReducedMotion: () => reduced() }));
const stop = vi.fn();
const addTicker = vi.fn((tick: (t: number, dt: number) => void) => {
  tick(1, 0.016);
  return stop;
});
vi.mock('./ticker', () => ({ addTicker: (t: (a: number, b: number) => void) => addTicker(t) }));

const mouth = (c: HTMLElement) => c.querySelector('[data-mfill]')?.getAttribute('d');

describe('TalkingCharacter', () => {
  afterEach(() => {
    vi.clearAllMocks();
    reduced.mockReturnValue(false);
  });

  it("se décrit à l'aide du texte quand on lui en donne un, et se cache sinon", () => {
    const named = render(<TalkingCharacter label="Kiki" />);
    expect(named.getByRole('img', { name: 'Kiki' })).toBeTruthy();
    const mute = render(<TalkingCharacter />);
    expect(mute.container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it("reprend le badge et le liseré du personnage de l'accueil, pour Kiki seulement", () => {
    const kiki = render(<TalkingCharacter />);
    expect(kiki.container.querySelector('[data-badge]')).toBeTruthy();
    expect(kiki.container.querySelector('[data-body] path[stroke="#5c5c5c"]')).toBeTruthy();
    const sam = render(<TalkingCharacter who="sam" />);
    expect(sam.container.querySelector('[data-badge]')).toBeNull();
    expect(sam.container.querySelector('[data-body] path[stroke="#5c5c5c"]')).toBeNull();
  });

  it('dessine la bouche à chaque image et coupe la boucle en partant', () => {
    const { container, unmount } = render(<TalkingCharacter mood="happy" />);
    expect(addTicker).toHaveBeenCalledTimes(1);
    expect(mouth(container)).toMatch(/^M/);
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('ouvre la bouche quand la voix parle', () => {
    const timeline = timeLine('Hello');
    const word = timeline.words[0];
    const mid = ((word?.t0 ?? 0) + (word?.t1 ?? 0)) / 2;
    const quiet = render(<TalkingCharacter />);
    const talk = render(<TalkingCharacter speech={() => mouthAt(timeline, mid)} />);
    expect(mouth(talk.container)).not.toBe(mouth(quiet.container));
  });

  it("n'anime rien en mouvement réduit : l'humeur s'affiche d'un coup", () => {
    reduced.mockReturnValue(true);
    const { container } = render(<TalkingCharacter mood="happy" />);
    expect(addTicker).not.toHaveBeenCalled();
    expect(mouth(container)).toMatch(/^M/);
  });

  it('habille Sam autrement que Kiki, sans casque', () => {
    const kiki = render(<TalkingCharacter />);
    expect(kiki.container.querySelector('[data-phones]')).toBeTruthy();
    kiki.unmount();
    expect(
      render(<TalkingCharacter who="sam" />).container.querySelector('[data-phones]'),
    ).toBeNull();
  });

  it('coiffe Jade d’un chignon, sans casque ni tablier', () => {
    const { container } = render(<TalkingCharacter who="jade" />);
    expect(container.querySelector('[data-phones]')).toBeNull();
    expect(container.querySelector('[data-hairfront] circle')?.getAttribute('cy')).toBe('30');
  });
});
