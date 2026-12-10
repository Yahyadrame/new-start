import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

const replace = vi.fn();
const ensureSession = vi.fn();
const trueFalseQuestions = vi.fn();
const matchQuestions = vi.fn();
const missingWordQuestions = vi.fn();
const stressQuestions = vi.fn();
const sendMissed = vi.fn();
const sendResult = vi.fn();
const fetchStreak = vi.fn();
const fetchDaily = vi.fn();
const fetchDueReviews = vi.fn();
const gradeReview = vi.fn();
const sendDailyResult = vi.fn();
const flushOutbox = vi.fn();
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../../shared/auth/session', () => ({ ensureSession }));
vi.mock('./games-api', () => ({
  trueFalseQuestions,
  matchQuestions,
  missingWordQuestions,
  stressQuestions,
  sendMissed,
  sendResult,
  fetchStreak,
  fetchDaily,
  sendDailyResult,
  fetchDueReviews,
  gradeReview,
  flushOutbox,
}));
const { GamesTab } = await import('./games-tab');

const t = fr.games;
const question = {
  kind: 'TRUE_FALSE',
  expressionId: 1,
  text: 'You know',
  meaningFr: 'tu sais',
  answer: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  ensureSession.mockResolvedValue({ accessToken: 'tok' });
  sendMissed.mockResolvedValue(undefined);
  flushOutbox.mockResolvedValue(undefined);
  sendResult.mockResolvedValue(0);
  fetchStreak.mockResolvedValue(0);
  fetchDueReviews.mockResolvedValue([]);
  fetchDaily.mockResolvedValue({ done: false, questions: [] });
  trueFalseQuestions.mockResolvedValue([question]);
});
afterEach(cleanup);

// Testing Library lit l'espace insécable d'un texte comme une espace (pas celle d'un nom de rôle).
const plain = (text: string) => text.replace(/\s+/g, ' ');
const playButton = (name: string) =>
  screen.getByRole('button', { name: t.playLabel.replace('{name}', name) });
const soon = [t.upcoming.line, t.upcoming.dictation];
async function open(name: string) {
  render(<GamesTab />);
  fireEvent.click(playButton(name));
  await screen.findByText('You know');
}

describe('GamesTab', () => {
  it('renvoie les résultats gardés hors connexion à l’ouverture puis au retour du réseau', async () => {
    render(<GamesTab />);
    await waitFor(() => expect(flushOutbox).toHaveBeenCalledWith('tok'));
    flushOutbox.mockClear();
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(flushOutbox).toHaveBeenCalledWith('tok'));
  });

  it('présente chaque jeu sur sa ligne : nom, phrase et bouton « Jouer », sans lancer de partie', async () => {
    render(<GamesTab />);
    const list = screen.getByRole('region', { name: t.grid });
    for (const key of [
      'trueFalse',
      'match',
      'missingWord',
      'listen',
      'stress',
      'sayIt',
      'timeAttack',
    ] as const) {
      const name = t.modes[key];
      const row = within(list)
        .getByRole('heading', { level: 3, name })
        .closest('li') as HTMLElement;
      expect(within(row).getByText(plain(t.hints[key]))).toBeTruthy();
      expect(within(row).getByRole('button').textContent).toBe(t.play);
    }
    await waitFor(() => expect(fetchStreak).toHaveBeenCalled());
    expect(trueFalseQuestions).not.toHaveBeenCalled();
    expect(matchQuestions).not.toHaveBeenCalled();
  });

  it('annonce les deux jeux à venir avec « Bientôt », sans bouton', () => {
    render(<GamesTab />);
    const list = screen.getByRole('region', { name: t.grid });
    for (const { name, hint } of soon) {
      const row = within(list)
        .getByRole('heading', { level: 3, name })
        .closest('li') as HTMLElement;
      expect(within(row).getByText(plain(hint))).toBeTruthy();
      expect(within(row).getByText(t.upcoming.badge)).toBeTruthy();
      expect(within(row).queryByRole('button')).toBeNull();
    }
    expect(within(list).getAllByRole('listitem')).toHaveLength(9);
  });

  it('montre un logo différent sur chaque ligne', () => {
    render(<GamesTab />);
    const rows = within(screen.getByRole('region', { name: t.grid })).getAllByRole('listitem');
    const logos = rows.map((row) => row.querySelector('svg')?.innerHTML);
    expect(logos).not.toContain(undefined);
    expect(new Set(logos).size).toBe(rows.length);
  });

  it('ouvre le jeu à la place de la liste et place le focus sur son titre', async () => {
    await open(t.modes.trueFalse);
    expect(screen.queryByRole('region', { name: t.grid })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { level: 2, name: t.modes.trueFalse }),
    );
  });

  it('amène le jeu ouvert en haut de l’écran', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    await open(t.modes.trueFalse);
    expect(scroll).toHaveBeenCalledWith({ block: 'start' });
    expect(scroll.mock.contexts[0]).toBe(screen.getByRole('heading', { name: t.modes.trueFalse }));
  });

  it('revient à la liste et rend le focus au bouton du jeu quitté', async () => {
    await open(t.modes.trueFalse);
    fireEvent.click(screen.getByRole('button', { name: t.back }));
    expect(document.activeElement).toBe(playButton(t.modes.trueFalse));
    expect(screen.queryByText('You know')).toBeNull();
  });

  it('ignore la réponse d’un jeu quitté avant son chargement', async () => {
    let late: (questions: unknown[]) => void = () => undefined;
    trueFalseQuestions.mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
    matchQuestions.mockReturnValue(new Promise(() => undefined));
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.trueFalse));
    await waitFor(() => expect(trueFalseQuestions).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: t.back }));
    fireEvent.click(playButton(t.modes.match));
    await waitFor(() => expect(matchQuestions).toHaveBeenCalled());
    await act(async () => late([question]));
    expect(screen.queryByText('You know')).toBeNull();
  });

  it('montre la série de jours', async () => {
    fetchStreak.mockResolvedValue(4);
    render(<GamesTab />);
    expect(await screen.findByText(t.streak.replace('{n}', '4'))).toBeTruthy();
  });

  it('écrit « 1 jour » au singulier', async () => {
    fetchStreak.mockResolvedValue(1);
    render(<GamesTab />);
    expect(await screen.findByText(/^1 jour d'affilée/)).toBeTruthy();
  });

  it('invite à démarrer une série quand elle est à zéro', async () => {
    render(<GamesTab />);
    expect(await screen.findByText(t.noStreak)).toBeTruthy();
  });

  it('cache la ligne quand la série ne se charge pas', async () => {
    fetchStreak.mockRejectedValue(new Error('x'));
    render(<GamesTab />);
    await waitFor(() => expect(fetchStreak).toHaveBeenCalled());
    expect(screen.queryByText(t.noStreak)).toBeNull();
  });

  it('affiche l’XP gagné à la fin de la partie', async () => {
    sendResult.mockResolvedValue(5);
    await open(t.modes.trueFalse);
    fireEvent.click(screen.getByRole('button', { name: t.trueFalse.true }));
    fireEvent.click(screen.getByRole('button', { name: t.finish }));
    expect(await screen.findByText('+5 XP')).toBeTruthy();
    expect(sendResult).toHaveBeenCalledWith('tok', 1);
  });

  it('n’affiche pas d’XP quand l’envoi échoue', async () => {
    sendResult.mockRejectedValue(new Error('x'));
    await open(t.modes.trueFalse);
    fireEvent.click(screen.getByRole('button', { name: t.trueFalse.true }));
    fireEvent.click(screen.getByRole('button', { name: t.finish }));
    await waitFor(() => expect(sendResult).toHaveBeenCalled());
    expect(screen.queryByText(/XP/)).toBeNull();
  });

  it('demande vingt questions pour le contre-la-montre', async () => {
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.timeAttack));
    expect(await screen.findByText('Combo x1')).toBeTruthy();
    expect(trueFalseQuestions).toHaveBeenLastCalledWith('tok', 20);
  });

  it('envoie les expressions ratées à la fin de la partie, sans bloquer si l’envoi échoue', async () => {
    sendMissed.mockRejectedValue(new Error('x'));
    await open(t.modes.trueFalse);
    fireEvent.click(screen.getByRole('button', { name: t.trueFalse.false }));
    fireEvent.click(screen.getByRole('button', { name: t.finish }));
    await waitFor(() => expect(sendMissed).toHaveBeenCalledWith('tok', [1]));
    expect(screen.getByText(t.end.title)).toBeTruthy();
  });

  it('charge les tableaux Associer depuis leur ligne', async () => {
    matchQuestions.mockResolvedValue([
      {
        kind: 'MATCH',
        pairs: [{ expressionId: 1, text: 'No way' }],
        meanings: [{ expressionId: 1, meaningFr: 'impossible' }],
      },
    ]);
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.match));
    expect(await screen.findByText(t.match.hint)).toBeTruthy();
    expect(matchQuestions).toHaveBeenCalledWith('tok', undefined);
  });

  it('charge les phrases à trou de Mot manquant depuis leur ligne', async () => {
    missingWordQuestions.mockResolvedValue([
      {
        kind: 'MISSING_WORD',
        expressionId: 1,
        sentence: 'I am ___.',
        choices: ['a', 'b', 'c', 'd'],
        answer: 'a',
      },
    ]);
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.missingWord));
    expect(await screen.findByText('I am ___.')).toBeTruthy();
    expect(missingWordQuestions).toHaveBeenCalledWith('tok', undefined);
  });

  it('lance Écoute et choisis avec les phrases de Mot manquant, sans montrer la phrase', async () => {
    missingWordQuestions.mockResolvedValue([
      {
        kind: 'MISSING_WORD',
        expressionId: 1,
        sentence: 'I am ___.',
        choices: ['a', 'b', 'c', 'd'],
        answer: 'a',
      },
    ]);
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.listen));
    expect(await screen.findByText(t.listen.hint)).toBeTruthy();
    expect(screen.queryByText('I am ___.')).toBeNull();
  });

  it('lance Dis-le avec cinq phrases', async () => {
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.sayIt));
    await waitFor(() => expect(missingWordQuestions).toHaveBeenCalledWith('tok', 5));
  });

  it('lance Le bon temps avec les mots accentués', async () => {
    stressQuestions.mockResolvedValue([
      { kind: 'STRESS', expressionId: 1, word: 'table', choices: ['ta', 'ble'], answer: 'ta' },
    ]);
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.stress));
    expect(await screen.findByText('table')).toBeTruthy();
    expect(stressQuestions).toHaveBeenCalledWith('tok', undefined);
  });

  it('charge les questions avec le jeton et lance la partie', async () => {
    await open(t.modes.trueFalse);
    expect(trueFalseQuestions).toHaveBeenCalledWith('tok', undefined);
  });

  it('renvoie vers l’accueil sans session', async () => {
    ensureSession.mockResolvedValue(null);
    render(<GamesTab />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
  });

  it('affiche une erreur quand le chargement échoue', async () => {
    trueFalseQuestions.mockRejectedValue(new Error('x'));
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.trueFalse));
    expect((await screen.findByRole('alert')).textContent).toBe(t.error);
  });

  it('dit qu’il manque des expressions quand l’API ne rend rien', async () => {
    trueFalseQuestions.mockResolvedValue([]);
    render(<GamesTab />);
    fireEvent.click(playButton(t.modes.trueFalse));
    expect(await screen.findByText(t.empty)).toBeTruthy();
  });

  it('recharge des questions en rejouant', async () => {
    await open(t.modes.trueFalse);
    fireEvent.click(screen.getByRole('button', { name: t.trueFalse.true }));
    fireEvent.click(screen.getByRole('button', { name: t.finish }));
    fireEvent.click(screen.getByRole('button', { name: t.end.replay }));
    await waitFor(() => expect(trueFalseQuestions).toHaveBeenCalledTimes(2));
  });
});
