import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { QUIZ_LENGTH, QUIZ_QUESTIONS, type QuizQuestion } from '@newstart/shared';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const bank = vi.hoisted(() => ({ next: undefined as QuizQuestion[] | undefined }));
const sound = vi.hoisted(() => ({ playPick: vi.fn(), playVerdict: vi.fn(), speak: vi.fn() }));
vi.mock('@newstart/shared', async (orig) => {
  const real = await orig<typeof import('@newstart/shared')>();
  return {
    ...real,
    nextQuestion: (...args: Parameters<typeof real.nextQuestion>) =>
      bank.next ? bank.next[args[0].length] : real.nextQuestion(...args),
  };
});
vi.mock('../../shared/sound/sound', async (orig) => ({ ...(await orig<object>()), ...sound }));
const { Quiz } = await import('./quiz');
const t = fr.quiz;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  bank.next = undefined;
});

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const banner = () =>
  screen
    .getAllByRole('status')
    .map((e) => e.textContent)
    .join('');
const gap: QuizQuestion = {
  id: 'g',
  level: 'A2',
  kind: 'gap',
  sentence: 'I ___ here.',
  choices: ['am', 'is'],
  answer: 'am',
};

describe('Quiz', () => {
  it('corrige une bonne réponse, puis rend le niveau à la fin', () => {
    bank.next = [gap, { ...gap, id: 'g2' }];
    const onDone = vi.fn();
    render(<Quiz onDone={onDone} />);
    expect(button(t.check)).toHaveProperty('disabled', true);
    click('am');
    expect(sound.playPick).toHaveBeenCalledWith('am');
    click(t.check);
    expect(banner()).toContain(t.right);
    expect(sound.playVerdict).toHaveBeenCalledWith(true);
    click(t.next);
    click('am');
    click(t.check);
    click(t.next);
    expect(onDone).toHaveBeenCalledWith('A2');
  });

  it('donne la bonne réponse après une erreur', () => {
    bank.next = [gap];
    render(<Quiz onDone={vi.fn()} />);
    click('is');
    click(t.check);
    expect(banner()).toContain(`${t.wrong} am`);
    expect(sound.playVerdict).toHaveBeenCalledWith(false);
  });

  it('remet une phrase dans l’ordre, mots répétés compris', () => {
    bank.next = [{ id: 'o', level: 'A2', kind: 'order', hint: 'x', words: ['no', 'no', 'way'] }];
    render(<Quiz onDone={vi.fn()} />);
    for (const word of ['no', 'no', 'way']) {
      const bag = screen.getByRole('group', { name: t.wordsLabel });
      fireEvent.click(within(bag).getAllByRole('button', { name: word })[0] as HTMLElement);
    }
    // Une pastille placée quitte la réserve ; la toucher de nouveau la retire de la phrase.
    expect(screen.getAllByRole('button', { name: 'no' })).toHaveLength(2);
    click(t.check);
    expect(banner()).toContain(t.right);
  });

  it('lit la question d’écoute à la demande, et le mot d’une image', () => {
    bank.next = [
      { id: 'l', level: 'A2', kind: 'listen', say: 'Turn left.', choices: ['a'], answer: 'a' },
      { id: 'i', level: 'A2', kind: 'image', word: 'key', choices: ['key'], answer: 'key' },
    ];
    render(<Quiz onDone={vi.fn()} />);
    click(t.listen);
    expect(sound.speak).toHaveBeenCalledWith('Turn left.');
    click('a');
    click(t.check);
    click(t.next);
    click('key');
    expect(sound.playPick).toHaveBeenCalledWith('key');
    click(t.images.key);
    click(t.check);
    expect(banner()).toContain(t.right);
  });

  it('va au bout de ses 8 questions sans voix anglaise, sans question d’écoute', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    const onDone = vi.fn();
    const { container } = render(<Quiz onDone={onDone} />);
    for (let i = 0; i < QUIZ_LENGTH; i++) {
      expect(screen.queryByRole('button', { name: t.listen })).toBeNull();
      const tile = container.querySelector('[data-choice]') as HTMLElement;
      fireEvent.click(tile);
      // Une phrase à ordonner demande au moins un mot.
      click(t.check);
      click(t.next);
    }
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a un dessin et un nom français pour chaque image de la banque', () => {
    for (const q of QUIZ_QUESTIONS) {
      if (q.kind !== 'image') continue;
      for (const choice of q.choices) {
        expect(existsSync(join(__dirname, `../../../public/quiz/${choice}.svg`))).toBe(true);
        expect(t.images).toHaveProperty(choice);
      }
    }
  });
});
