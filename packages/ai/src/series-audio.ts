import { createHash } from 'node:crypto';
import { ProviderError } from './providers/http.js';

/** Voix préparées de la série (NS-403) : quoi enregistrer, et jusqu'où le quota le permet. */
export interface Clip {
  text: string;
  speaker: string;
  /** Chemin sous `apps/web/public/audio/`. */
  file: string;
}

interface Script {
  id: string;
  lines: readonly { speaker: string; en: string }[];
  expressions: readonly { en: string }[];
  roleplay?: Opening;
  variant?: Opening;
}

interface Opening {
  aiRoles: readonly string[];
  opening: string;
}

export function episodeClips({ id, lines, expressions, roleplay, variant }: Script): Clip[] {
  const clips = new Map<string, Clip>();
  // Les ouvertures d'abord : elles ne sont que deux et le quota est court.
  const openings = [roleplay, variant].flatMap((scene) =>
    scene ? [{ speaker: scene.aiRoles[0] ?? 'jade', en: scene.opening }] : [],
  );
  const all = [...openings, ...lines, ...expressions.map(({ en }) => ({ speaker: 'jade', en }))];
  for (const { speaker, en: text } of all) {
    if (text.includes('[prénom]') || clips.has(text)) continue;
    const hash = createHash('sha1').update(`${speaker}|${text}`).digest('hex').slice(0, 10);
    clips.set(text, { text, speaker, file: `${id}/${hash}.mp3` });
  }
  return [...clips.values()];
}

export async function generateClips(
  clips: readonly Clip[],
  manifest: Record<string, string>,
  make: (clip: Clip) => Promise<void>,
): Promise<'complete' | 'quota'> {
  for (const clip of clips) {
    if (manifest[clip.text]) continue;
    try {
      await make(clip);
    } catch (error) {
      if (error instanceof ProviderError && error.status === 429) return 'quota';
      throw error;
    }
    manifest[clip.text] = `/audio/${clip.file}`;
  }
  return 'complete';
}
