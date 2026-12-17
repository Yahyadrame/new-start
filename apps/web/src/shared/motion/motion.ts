import { useSyncExternalStore } from 'react';

/** Durées et courbes communes aux animations de l'appli (150 à 250 ms pour un geste, plus pour une scène). */
export const MOTION = {
  fast: 150,
  base: 250,
  scene: 600,
  /** Courbe qui dépasse un peu la cible : le « pop » des bonnes réponses. */
  pop: 'cubic-bezier(0.2, 1.4, 0.4, 1)',
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;

const QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(QUERY).matches;
}

function subscribe(onChange: () => void) {
  const list = window.matchMedia?.(QUERY);
  list?.addEventListener('change', onChange);
  return () => list?.removeEventListener('change', onChange);
}

/** Vrai quand l'appareil demande moins de mouvement : on affiche alors l'état final, sans animer. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}

/** Durée à utiliser : nulle en mouvement réduit. */
export const motionDuration = (ms: number) => (prefersReducedMotion() ? 0 : ms);
