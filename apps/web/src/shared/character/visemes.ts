/** Formes de bouche : ouverture et arrondi, de 0 à 1. */
export type Mouth = readonly [open: number, round: number];

/**
 * Table lettre vers bouche. Dans l'appli, ces valeurs viendront des phonèmes calculés
 * une fois, à la fabrication des voix. En attendant, la bouche est devinée lettre par lettre.
 */
const VIS = new Map<string, Mouth>(
  Object.entries({
    a: [0.9, 0.12],
    e: [0.6, 0.08],
    i: [0.42, 0],
    y: [0.38, 0],
    o: [0.78, 0.82],
    u: [0.46, 0.95],
    w: [0.22, 0.95],
    m: [0, 0.1],
    b: [0, 0.1],
    p: [0, 0.1],
    f: [0.12, 0],
    v: [0.12, 0],
    t: [0.26, 0.05],
    d: [0.3, 0.05],
    n: [0.24, 0.05],
    l: [0.34, 0.05],
    s: [0.18, 0],
    z: [0.18, 0],
    r: [0.3, 0.55],
    h: [0.46, 0.1],
    k: [0.34, 0.15],
    g: [0.34, 0.15],
    c: [0.3, 0.15],
    j: [0.3, 0.6],
    q: [0.3, 0.7],
    x: [0.3, 0.15],
  } as Record<string, Mouth>),
);

const REST: Mouth = [0, 0];

/** Un mot et le moment où il se dit, en secondes depuis le début de la réplique. */
export interface TimedWord {
  w: string;
  t0: number;
  t1: number;
}
export interface Timeline {
  words: TimedWord[];
  total: number;
}

const letters = (word: string) => word.replace(/[^a-z]/gi, '').toLowerCase();

/** Chronologie estimée d'une réplique : la durée d'un mot suit sa longueur, une pause suit la ponctuation. */
export function timeLine(text: string): Timeline {
  const words: TimedWord[] = [];
  let t = 0;
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const n = w.replace(/[^a-z']/gi, '').length || 1;
    const d = 0.15 + 0.056 * n;
    words.push({ w, t0: t, t1: t + d });
    t += d + (/[.,!?…]$/.test(w) ? 0.26 : 0.045);
  }
  return { words, total: t + 0.1 };
}

/** Forme de la bouche à l'instant `t` : la lettre en cours dans le mot en cours, fermée entre deux mots. */
export function mouthAt(tl: Timeline, t: number): Mouth {
  const word = tl.words.find((x) => t >= x.t0 && t < x.t1);
  if (!word) return REST;
  const l = letters(word.w) || 'a';
  const i = Math.min(l.length - 1, Math.floor(((t - word.t0) / (word.t1 - word.t0)) * l.length));
  const pair = l.slice(i, i + 2);
  if (pair === 'th') return [0.2, 0];
  if (pair === 'oo') return [0.4, 1];
  return VIS.get(l.charAt(i)) ?? [0.3, 0.2];
}

/** Bouche d'une voix enregistrée à l'instant `t` : piste d'une lettre par 40 ms (NS-805). */
export const trackMouth = (track: string, t: number): Mouth =>
  VIS.get(track.charAt(Math.floor(t * 25))) ?? REST;

/** Indice du mot à allumer à l'instant `t` (-1 avant le premier). */
export function wordAt(tl: Timeline, t: number): number {
  return tl.words.reduce((found, x, i) => (t >= x.t0 - 0.02 ? i : found), -1);
}
