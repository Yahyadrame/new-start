import { z } from 'zod';

/** Les épisodes de la saison 1, dans l'ordre ; chacun a son fichier `content/series/s1/eNN.json`. */
export const SEASON_1_EPISODE_IDS: readonly string[] = Array.from(
  { length: 7 },
  (_, i) => `s1e0${i + 1}`,
);

export const EpisodeStatus = z.enum(['done', 'available', 'locked']);
export type EpisodeStatus = z.infer<typeof EpisodeStatus>;

/** Réponse de `GET /series/:season` et de `POST /episodes/:id/progress`. */
export const SeriesProgress = z.object({
  episodes: z.array(z.object({ id: z.string(), status: EpisodeStatus })),
});
export type SeriesProgress = z.infer<typeof SeriesProgress>;

/** Corps de `POST /episodes/:id/progress`. Les étapes du lecteur (NS-403) s'ajouteront ici. */
export const EpisodeStepDone = z.object({ step: z.literal('done') });
