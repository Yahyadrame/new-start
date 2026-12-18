import type { SttWord } from './types.js';

const letters = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Début de chaque mot d'une réplique, en millièmes de la durée du fichier (NS-805).
 * La transcription ne découpe pas toujours comme le script : on cale lettre par lettre.
 */
export function wordStarts(
  text: string,
  heard: readonly SttWord[],
  duration: number,
): number[] | undefined {
  const times = heard.flatMap(({ word, start, end }) => {
    const n = letters(word).length;
    return Array.from({ length: n }, (_, i) => start + ((end - start) * i) / n);
  });
  if (!times.length || !(duration > 0)) return undefined;
  const words = text.split(/\s+/).filter(Boolean);
  const total = letters(words.join('')).length || 1;
  let before = 0;
  return words.map((word) => {
    const at = Math.min(times.length - 1, Math.floor((before / total) * times.length));
    before += letters(word).length;
    return Math.round(((times[at] as number) / duration) * 1000);
  });
}
