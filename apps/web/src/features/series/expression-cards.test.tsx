import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import { ExpressionCards } from './expression-cards';

// Voix du téléphone : aucune réplique enregistrée ici.
vi.mock('./audio-manifest.json', () => ({ default: {} }));

const t = fr.series.cards;
const expressions = [
  { en: 'Nice to meet you', fr: 'Ravi de te rencontrer', tip: 'À la première rencontre.' },
  { en: "I'm [prénom]", fr: "Je m'appelle [prénom]", tip: 'Pour se présenter, [prénom].' },
];
const speak = vi.fn();
const cancel = vi.fn();
let voices: { lang: string }[] = [];

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const card = () => screen.getByRole('button', { name: new RegExp(`${t.see}|Ravi|Je m'appelle`) });
const flip = () => fireEvent.click(card());
const position = (n: number) =>
  fr.series.player.position.replace('{n}', String(n)).replace('{total}', '2');

beforeEach(() => {
  voices = [];
  vi.stubGlobal('speechSynthesis', {
    speak,
    cancel,
    getVoices: () => voices,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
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

describe('ExpressionCards', () => {
  const show = () => render(<ExpressionCards expressions={expressions} name="Awa" />);

  it("montre l'anglais d'abord", () => {
    show();
    expect(screen.getByText(position(1))).toBeTruthy();
    expect(screen.getByText('Nice to meet you').getAttribute('lang')).toBe('en');
    expect(screen.queryByText('À la première rencontre.')).toBeNull();
  });

  it('retourne la carte puis revient', () => {
    show();
    flip();
    expect(screen.getByText('Ravi de te rencontrer')).toBeTruthy();
    expect(screen.getByText('À la première rencontre.')).toBeTruthy();
    flip();
    expect(screen.queryByText('Ravi de te rencontrer')).toBeNull();
    expect(screen.queryByText('À la première rencontre.')).toBeNull();
  });

  it("revient à l'anglais en changeant de carte et coupe le son", () => {
    show();
    flip();
    click(t.listen);
    cancel.mockClear();
    click(t.next);
    expect(screen.getByText(position(2))).toBeTruthy();
    expect(screen.getByText("I'm Awa")).toBeTruthy();
    expect(screen.queryByText('Pour se présenter, Awa.')).toBeNull();
    expect(cancel).toHaveBeenCalled();
  });

  it('désactive les extrémités', () => {
    show();
    expect(button(t.previous).disabled).toBe(true);
    expect(button(t.next).disabled).toBe(false);
    click(t.next);
    expect(button(t.previous).disabled).toBe(false);
    expect(button(t.next).disabled).toBe(true);
  });

  it("lit l'expression anglaise, sans enchaîner", () => {
    show();
    flip();
    click(t.listen);
    expect(speak).toHaveBeenCalledTimes(1);
    const utterance = speak.mock.calls[0]?.[0] as { text: string; onend: () => void };
    expect(utterance.text).toBe('Nice to meet you');
    utterance.onend();
    expect(screen.getByText(position(1))).toBeTruthy();
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('« Écouter » allume le mot dit', async () => {
    show();
    click(t.listen);
    await waitFor(() => expect(screen.getByText('Nice').className).toContain('bg-accent'));
  });

  it('sans voix anglaise, la carte se retourne toujours', () => {
    voices = [{ lang: 'fr-FR' }];
    show();
    expect(button(t.listen).disabled).toBe(true);
    expect(screen.getByText(fr.series.player.noVoice)).toBeTruthy();
    flip();
    expect(screen.getByText('Ravi de te rencontrer')).toBeTruthy();
  });

  it("remplace [prénom] à l'écran et dans la voix", () => {
    show();
    click(t.next);
    click(t.listen);
    expect((speak.mock.calls[0]?.[0] as { text: string }).text).toBe("I'm Awa");
    flip();
    expect(screen.getByText("Je m'appelle Awa")).toBeTruthy();
    expect(screen.getByText('Pour se présenter, Awa.')).toBeTruthy();
    expect(document.body.textContent).not.toContain('[prénom]');
  });
});
