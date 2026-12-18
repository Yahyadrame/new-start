import type { PrismaService } from '../prisma/prisma.service.js';

/** Jours sans activité qu'une semaine (lundi à dimanche) pardonne sans casser la série (NS-809). */
const REST_PER_WEEK = 2;
const DAY = 86_400_000;

interface StreakState {
  streakDays: number;
  /** Dernier jour d'activité, au format AAAA-MM-JJ. */
  lastActiveDay: string | null;
  paused: boolean;
  /** Jours de repos déjà pris (AAAA-MM-JJ). */
  restDays?: string[];
}

/** Le jour (AAAA-MM-JJ) de `now` dans le fuseau de la personne. */
export const localDay = (now: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Le lundi de la semaine d'un jour AAAA-MM-JJ. */
const weekOf = (day: string) => {
  const time = Date.parse(`${day}T00:00:00Z`);
  return toDay(time - ((new Date(time).getUTCDay() + 6) % 7) * DAY);
};

/**
 * Les jours de repos après le trou entre la dernière activité et `today`,
 * ou `null` quand une semaine en demanderait plus que permis : la série est rompue.
 */
function rest(state: StreakState, today: string): string[] | null {
  if (!state.lastActiveDay) return null;
  const from = Date.parse(`${state.lastActiveDay}T00:00:00Z`);
  const gap = (Date.parse(`${today}T00:00:00Z`) - from) / DAY - 1;
  // Au-delà de deux semaines de repos possibles, inutile de compter.
  if (gap > 2 * REST_PER_WEEK) return null;
  const used = [...(state.restDays ?? [])];
  for (let i = 1; i <= gap; i++) used.push(toDay(from + i * DAY));
  const tooMany = used.some(
    (day) => used.filter((other) => weekOf(other) === weekOf(day)).length > REST_PER_WEEK,
  );
  // Seule la semaine en cours compte pour la suite.
  return tooMany ? null : used.filter((day) => weekOf(day) === weekOf(today));
}

/**
 * Série de jours après une activité le jour `today` :
 * déjà comptée aujourd'hui = inchangée, hier ou jours de repos = +1, sinon repart à 1.
 * En mode pause la série est gelée : le jour est noté, elle ne bouge pas.
 */
export function nextStreak(state: StreakState, today: string): number {
  if (state.lastActiveDay === today || state.paused) return state.streakDays;
  return rest(state, today) ? state.streakDays + 1 : 1;
}

/** Série à afficher : rompue (0) si les jours de repos ne suffisent plus, sauf en mode pause. */
export function currentStreak(state: StreakState, today: string): number {
  if (state.paused || state.lastActiveDay === today) return state.streakDays;
  return rest(state, today) ? state.streakDays : 0;
}

/**
 * Les champs `User` à écrire avec l'XP gagné : série et dernier jour d'activité.
 * Rend `{}` pour un compte inconnu ; à utiliser dans le même `update` que l'incrément d'XP.
 */
export async function streakUpdate(
  db: Pick<PrismaService, 'user'>,
  userId: string,
  now: Date = new Date(),
) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      streakDays: true,
      lastActiveDay: true,
      restDays: true,
      timezone: true,
      pausedUntil: true,
    },
  });
  if (!user) return {};
  const today = localDay(now, user.timezone);
  const state = {
    streakDays: user.streakDays,
    lastActiveDay: user.lastActiveDay?.toISOString().slice(0, 10) ?? null,
    paused: user.pausedUntil !== null && user.pausedUntil > now,
    restDays: user.restDays,
  };
  const restDays =
    state.paused || state.lastActiveDay === today ? state.restDays : (rest(state, today) ?? []);
  return {
    streakDays: nextStreak(state, today),
    lastActiveDay: new Date(`${today}T00:00:00Z`),
    restDays,
  };
}
