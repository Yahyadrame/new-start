import type { Mouth } from './visemes';

/** Tout ce qui bouge sur le visage et le buste, en valeurs douces qui rejoignent leur cible. */
export interface Pose {
  open: number;
  round: number;
  smile: number;
  browY: number;
  browT: number;
  browD: number;
  /** Paupières : 1 ouvertes, 0 fermées. */
  lids: number;
  wide: number;
  laugh: number;
  yaw: number;
  tilt: number;
  bob: number;
  gx: number;
  gy: number;
  shrug: number;
  hand: number;
  wave: number;
  blush: number;
}

export const MOODS = [
  'idle',
  'listen',
  'happy',
  'cheer',
  'laugh',
  'oops',
  'think',
  'wave',
  'sleepy',
  'shrug',
  'proud',
] as const;
export type Mood = (typeof MOODS)[number];

export const REST_POSE: Pose = {
  open: 0,
  round: 0,
  smile: 0.25,
  browY: 0,
  browT: 0,
  browD: 0,
  lids: 1,
  wide: 1,
  laugh: 0,
  yaw: 0,
  tilt: 0,
  bob: 0,
  gx: 0,
  gy: 0,
  shrug: 0,
  hand: 0,
  wave: 0,
  blush: 0.35,
};

/** Cible de chaque humeur ; `st` est le temps écoulé depuis le début de l'humeur, en secondes. */
export function moodTargets(mood: Mood, st: number): Pose {
  const T = { ...REST_POSE };
  const s = Math.sin;
  switch (mood) {
    case 'listen':
      Object.assign(T, { smile: 0.4, tilt: 4, bob: Math.max(0, s(st * 2.4)) * -1.6 });
      break;
    case 'happy':
      Object.assign(T, {
        smile: 1,
        open: 0.32,
        browY: -4,
        lids: 0.85,
        blush: 0.7,
        bob: -Math.abs(s(st * 7)) * 5 * Math.exp(-st * 1.5),
      });
      break;
    case 'cheer':
      Object.assign(T, {
        smile: 1,
        open: 0.5,
        browY: -5,
        hand: 1,
        wave: s(st * 9) * 10,
        blush: 0.7,
        bob: -Math.abs(s(st * 6)) * 6,
      });
      break;
    case 'laugh':
      Object.assign(T, {
        smile: 1,
        open: 0.5 + 0.2 * s(st * 20),
        laugh: 1,
        browY: -4,
        bob: s(st * 20) * 1.4,
        shrug: 2 + s(st * 20) * 1.5,
        tilt: -5,
        blush: 0.8,
      });
      break;
    case 'oops':
      Object.assign(T, {
        smile: -0.15,
        open: 0.42,
        round: 0.85,
        browY: -7,
        browT: 4,
        wide: 1.14,
        lids: 1.05,
        shrug: 3,
      });
      break;
    case 'think':
      Object.assign(T, { smile: 0.05, browD: -5, gx: 0.6, gy: -0.7, tilt: -3 });
      break;
    case 'wave':
      Object.assign(T, { smile: 0.9, hand: 1, wave: s(st * 8) * 16, browY: -3, blush: 0.6 });
      break;
    case 'sleepy':
      Object.assign(T, { smile: 0.45, lids: 0.45, tilt: -6, bob: s(st * 1.3) * 1.5 });
      break;
    case 'shrug':
      Object.assign(T, {
        shrug: 7 * Math.exp(-st * 1.2),
        browY: -5,
        browT: 3,
        smile: 0.3,
        tilt: 5,
      });
      break;
    case 'proud':
      Object.assign(T, { smile: 0.85, browY: -2, lids: 0.8, tilt: 3, blush: 0.55 });
      break;
    default:
      break;
  }
  return T;
}

/** Ajoute la parole à une cible : la bouche suit la voix, la tête balance un peu. */
export function withSpeech(target: Pose, mouth: Mouth, t: number): Pose {
  return {
    ...target,
    open: Math.max(target.open * 0.4, mouth[0]),
    round: mouth[1],
    smile: Math.min(target.smile, 0.35),
    tilt: target.tilt + Math.sin(t * 2.1) * 2.2,
    bob: target.bob + Math.sin(t * 4.7) * 0.9,
  };
}

/** Rapproche la pose de sa cible. La bouche réagit vite, le bras et la tête lentement. */
export function stepPose(p: Pose, target: Pose, dt: number): Pose {
  const out = { ...p };
  for (const key of Object.keys(p) as (keyof Pose)[]) {
    const rate = key === 'open' || key === 'round' ? 28 : key === 'hand' || key === 'yaw' ? 7 : 16;
    out[key] = p[key] + (target[key] - p[key]) * (1 - Math.exp(-dt * rate));
  }
  return out;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const f = (n: number) => n.toFixed(2);

/** Tracé de la bouche (ouverture, arrondi, sourire) et position de la langue et des dents. */
export function mouthShape(p: Pose) {
  const o = clamp(p.open, 0, 1);
  const rd = clamp(p.round, 0, 1);
  const sm = p.smile;
  const w = 15 * (1 - 0.4 * rd) + 4 * Math.max(0, sm);
  const h = 1.4 + o * 17 * (1 - 0.12 * rd);
  const lift = sm * 4;
  const yu = -h * 0.42 - lift * 0.3;
  const yl = h * 1.12 + Math.max(0, sm) * 5 * (1 - o * 0.5) - lift * 0.2;
  return {
    d: `M${f(-w)} ${f(-lift)}Q0 ${f(yu)} ${f(w)} ${f(-lift)}Q0 ${f(yl)} ${f(-w)} ${f(-lift)}Z`,
    teethY: yu - 3,
    teethH: Math.max(0, 3 + h * 0.42 * (1 - rd)),
    tongueY: yl * 0.62,
    tongueRx: w * 0.55,
  };
}

/** Hauteur de la paupière à dessiner : le clignement (0 à 1) ferme l'œil en plus de l'humeur. */
export const lidHeight = (p: Pose, blink: number) =>
  (1 - clamp(1 - Math.max(blink, 1 - p.lids), 0, 1)) * 27;
