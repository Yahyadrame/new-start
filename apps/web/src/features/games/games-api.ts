import type {
  DueReviewItem,
  GradeReview,
  MatchQuestion,
  MissingWordQuestion,
  TrueFalseQuestion,
} from '@newstart/shared';

export class GamesError extends Error {
  constructor(readonly status: number) {
    super(`games ${status}`);
  }
}

const POOL_MAX = 60;

function readPool<T>(type: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(`ns.games.${type}`) ?? '[]') as T[];
  } catch {
    return [];
  }
}

/** Garde les dernières questions reçues (sans doublon) pour jouer hors connexion. */
function savePool<T>(type: string, fresh: T[]): void {
  const seen = new Set(fresh.map((q) => JSON.stringify(q)));
  const older = readPool<T>(type).filter((q) => !seen.has(JSON.stringify(q)));
  try {
    localStorage.setItem(
      `ns.games.${type}`,
      JSON.stringify([...fresh, ...older].slice(0, POOL_MAX)),
    );
  } catch {
    // stockage plein ou refusé : le jeu en ligne marche quand même
  }
}

/** Mélange une copie (clés tirées avec crypto, pour ne pas dépendre de Math.random). */
function shuffled<T>(list: T[]): T[] {
  const keys = crypto.getRandomValues(new Uint32Array(list.length));
  return list
    .map((q, i) => ({ q, k: keys.at(i) ?? 0 }))
    .sort((a, b) => a.k - b.k)
    .map((e) => e.q);
}

async function questions<T>(type: string, token: string, count: number): Promise<T[]> {
  let res: Response;
  try {
    res = await fetch(`/api/games/${type}/questions?count=${count}`, {
      headers: { authorization: `Bearer ${token}` },
    });
  } catch (error) {
    // Pas de réseau : on rejoue des questions déjà reçues (NS-305).
    const pool = readPool<T>(type);
    if (pool.length === 0) throw error;
    return shuffled(pool).slice(0, count);
  }
  if (!res.ok) throw new GamesError(res.status);
  const list = (await res.json()) as T[];
  savePool(type, list);
  return list;
}

/** Des questions Vrai ou faux ; la réponse est dans la question, l'écran corrige seul. */
export const trueFalseQuestions = (token: string, count = 10) =>
  questions<TrueFalseQuestion>('true-false', token, count);

/** Des tableaux Associer : quatre expressions à relier à leur sens. */
export const matchQuestions = (token: string, count = 3) =>
  questions<MatchQuestion>('match', token, count);

/** Des phrases à trou : quatre expressions au choix. */
export const missingWordQuestions = (token: string, count = 8) =>
  questions<MissingWordQuestion>('missing-word', token, count);

/** Les expressions ratées pendant une partie deviennent des cartes de révision. */
export async function sendMissed(token: string, expressionIds: number[]): Promise<void> {
  if (expressionIds.length === 0) return;
  const res = await fetch('/api/reviews/missed', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ expressionIds }),
  });
  if (!res.ok) throw new GamesError(res.status);
}

/** Le bilan d'une partie : combien de bonnes réponses, et quelles expressions ratées. */
export interface GameOutcome {
  correct: number;
  missedIds: number[];
}

/** Fin de partie : l'XP gagné (5 par bonne réponse), calculé par l'API. */
export async function sendResult(token: string, correct: number): Promise<number> {
  const res = await fetch('/api/games/results', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ correct }),
  });
  if (!res.ok) throw new GamesError(res.status);
  return ((await res.json()) as { gained: number }).gained;
}

/** Série de jours de la personne (lue dans son résumé de progrès). */
export async function fetchStreak(token: string): Promise<number> {
  const res = await fetch('/api/progress', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new GamesError(res.status);
  return ((await res.json()) as { streakDays: number }).streakDays;
}

export interface DailyChallenge {
  done: boolean;
  questions: TrueFalseQuestion[];
}

/** Le défi du jour : mêmes questions pour tous, et si la personne l'a déjà terminé. */
export async function fetchDaily(token: string): Promise<DailyChallenge> {
  const res = await fetch('/api/games/daily', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new GamesError(res.status);
  return (await res.json()) as DailyChallenge;
}

/** Fin du défi : l'XP gagné et la part du bonus du jour (0 si déjà pris). */
export async function sendDailyResult(
  token: string,
  correct: number,
): Promise<{ gained: number; bonus: number }> {
  const res = await fetch('/api/games/daily/results', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ correct }),
  });
  if (!res.ok) throw new GamesError(res.status);
  return (await res.json()) as { gained: number; bonus: number };
}

/** Les cartes à réviser aujourd'hui (au plus 20, calculées par l'API). */
export async function fetchDueReviews(token: string): Promise<DueReviewItem[]> {
  const res = await fetch('/api/reviews/due', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new GamesError(res.status);
  return (await res.json()) as DueReviewItem[];
}

/** Note une carte ; l'API recalcule la prochaine date. */
export async function gradeReview(
  token: string,
  cardId: string,
  grade: GradeReview['grade'],
): Promise<void> {
  const res = await fetch(`/api/reviews/${cardId}/grade`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ grade }),
  });
  if (!res.ok) throw new GamesError(res.status);
}
