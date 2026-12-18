import type { SttWord } from './types.js';

const letters = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Début et fin de chaque mot d'une réplique, en secondes (NS-805).
 * La transcription ne découpe pas toujours comme le script : on cale lettre par lettre.
 */
export function wordSpans(
  text: string,
  heard: readonly SttWord[],
): [start: number, end: number][] | undefined {
  const times = heard.flatMap(({ word, start, end }) => {
    const n = letters(word).length;
    const step = (end - start) / n;
    return Array.from({ length: n }, (_, i) => [start + step * i, start + step * (i + 1)] as const);
  });
  if (!times.length) return undefined;
  const words = text.split(/\s+/).filter(Boolean);
  const total = letters(words.join('')).length || 1;
  const at = (before: number) =>
    Math.min(times.length - 1, Math.floor((before / total) * times.length));
  let before = 0;
  return words.map((word) => {
    const first = at(before);
    before += letters(word).length;
    const last = Math.max(first, at(before) - (before < total ? 1 : 0));
    return [
      (times[first] as readonly [number, number])[0],
      (times[last] as readonly [number, number])[1],
    ];
  });
}

/** Début de chaque mot, en millièmes de la durée du fichier. */
export const wordStarts = (
  spans: readonly (readonly [number, number])[],
  duration: number,
): number[] | undefined =>
  duration > 0 ? spans.map(([start]) => Math.round((start / duration) * 1000)) : undefined;
