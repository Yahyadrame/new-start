/**
 * Piste de bouche d'une réplique (NS-805) : une lettre par image de 40 ms, `_` bouche au repos.
 * Les lettres sont celles de la table des formes de l'appli (shared/character/visemes.ts).
 */
export const MOUTH_FPS = 25;

/** Son du dictionnaire CMU vers formes. Une diphtongue en a deux. */
// prettier-ignore
const SHAPES: Record<string, string> = {
  AA: 'a', AE: 'a', AH: 'e', AO: 'o', AW: 'au', AY: 'ai', EH: 'e', ER: 'r', EY: 'ei',
  IH: 'i', IY: 'i', OW: 'ou', OY: 'oi', UH: 'u', UW: 'u',
  B: 'm', P: 'm', M: 'm', F: 'f', V: 'f', W: 'w', Y: 'i', R: 'r',
  D: 't', T: 't', N: 't', L: 't', TH: 't', DH: 't', S: 's', Z: 's',
  CH: 'j', JH: 'j', SH: 'j', ZH: 'j', HH: 'h', K: 'h', G: 'h', NG: 'h',
};

function shapes(word: string, dictionary: Readonly<Record<string, string>>): string {
  const spoken = word
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/^[^a-z]+|[^a-z']+$/g, '');
  const said = dictionary[spoken];
  // Mot inconnu (prénom, onomatopée) : ses lettres donnent une bouche approchée.
  if (!said) return spoken.replace(/[^a-z]/g, '');
  return said
    .split(' ')
    .map((sound) => SHAPES[sound.replace(/\d/, '')] ?? '')
    .join('');
}

/** `spans` : début et fin de chaque mot du script, en secondes. */
export function mouthTrack(
  text: string,
  spans: readonly (readonly [start: number, end: number])[],
  dictionary: Readonly<Record<string, string>>,
): string {
  const words = text.split(/\s+/).filter(Boolean);
  const frames = Array.from(
    { length: Math.ceil(Math.max(0, ...spans.map(([, end]) => end)) * MOUTH_FPS) },
    () => '_',
  );
  spans.forEach(([start, end], w) => {
    const mouth = shapes(words[w] ?? '', dictionary);
    // Image `i` : on regarde son milieu.
    for (let i = Math.round(start * MOUTH_FPS); (i + 0.5) / MOUTH_FPS < end; i++) {
      const done = Math.max(0, ((i + 0.5) / MOUTH_FPS - start) / (end - start));
      frames[i] = mouth[Math.floor(done * mouth.length)] ?? '_';
    }
  });
  return frames.join('').replace(/_+$/, '');
}
