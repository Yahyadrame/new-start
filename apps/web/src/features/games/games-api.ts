import type {
  DueReviewItem,
  GradeReview,
  MatchQuestion,
  MissingWordQuestion,
  StressQuestion,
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

/** Des mots dont il faut trouver la syllabe accentuée. */
export const stressQuestions = (token: string, count = 8) =>
  questions<StressQuestion>('stress', token, count);

const OUTBOX_KEY = 'ns.games.outbox';
const OUTBOX_MAX = 50;

interface Queued {
  path: string;
  body: unknown;
}

function readOutbox(): Queued[] {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]') as Queued[];
  } catch {
    return [];
  }
}

function writeOutbox(list: Queued[]): void {
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-OUTBOX_MAX)));
  } catch {
    // stockage refusé : on perd juste un bonus
  }
}

function postJson(path: string, token: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/**
 * Envoie un résultat de partie. Sans réseau, il part dans une file (localStorage) et on rend null :
 * il sera renvoyé au retour de la connexion (NS-305). Une erreur de l'API reste une erreur.
 */
async function postOrQueue<T>(path: string, token: string, body: unknown): Promise<T | null> {
  let res: Response;
  try {
    res = await postJson(path, token, body);
  } catch {
    writeOutbox([...readOutbox(), { path, body }]);
    return null;
  }
  if (!res.ok) throw new GamesError(res.status);
  return (await res.json().catch(() => null)) as T | null;
}

/** Renvoie les résultats gardés hors connexion, dans l'ordre. S'arrête au premier échec réseau. */
export async function flushOutbox(token: string): Promise<void> {
  let rest = readOutbox();
  while (rest.length > 0) {
    const [next, ...others] = rest;
    if (!next) break;
    try {
      const res = await postJson(next.path, token, next.body);
      // 401/5xx : on garde pour plus tard ; les autres refus (4xx) ne passeront jamais.
      if (res.status === 401 || res.status >= 500) break;
    } catch {
      break;
    }
    rest = others;
    writeOutbox(rest);
  }
}

/** Les expressions ratées pendant une partie deviennent des cartes de révision. */
export async function sendMissed(token: string, expressionIds: number[]): Promise<void> {
  if (expressionIds.length === 0) return;
  await postOrQueue('/api/reviews/missed', token, { expressionIds });
}

/** Le bilan d'une partie : combien de bonnes réponses, et quelles expressions ratées. */
export interface GameOutcome {
  correct: number;
  missedIds: number[];
}

/** Fin de partie : l'XP gagné (5 par bonne réponse), calculé par l'API. */
export async function sendResult(token: string, correct: number): Promise<number | null> {
  const res = await postOrQueue<{ gained: number }>('/api/games/results', token, { correct });
  return res?.gained ?? null;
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

/** Fin du défi : l'XP gagné et la part du bonus du jour (0 si déjà pris) ; null hors connexion. */
export const sendDailyResult = (token: string, correct: number) =>
  postOrQueue<{ gained: number; bonus: number }>('/api/games/daily/results', token, { correct });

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
