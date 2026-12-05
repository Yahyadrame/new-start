import { readFileSync } from 'node:fs';
import { Episode, SEASON_1_EPISODE_IDS } from '@newstart/shared';

// Six niveaux remontent à la racine du dépôt, et à `/` dans l'image (voir le Dockerfile).
const FOLDER = new URL('../../../../../../content/series/s1/', import.meta.url);

/** Les épisodes de la saison 1, lus une fois dans `content/`. */
export function loadEpisodes(): Map<string, Episode> {
  return new Map(
    SEASON_1_EPISODE_IDS.map((id) => {
      const json = readFileSync(new URL(`${id.slice(2)}.json`, FOLDER), 'utf8');
      return [id, Episode.parse(JSON.parse(json))];
    }),
  );
}
