import { SEASON_1_EPISODE_IDS, type SeriesProgress } from '@newstart/shared';
import { episodeStatuses } from '../domain/unlock.js';

export const SERIES_STORE = Symbol('SERIES_STORE');

/** XP d'un épisode terminé (NS-501). */
export const EPISODE_XP = 30;

export interface SeriesStore {
  /** Jour local d'aujourd'hui et jour de fin de chaque épisode terminé. */
  progress(userId: string): Promise<{ today: string; doneDays: Map<string, string> }>;
  /** Marque l'épisode terminé le jour `day` et donne l'XP ; sans effet s'il l'est déjà. */
  complete(userId: string, episodeId: string, day: string, xp: number): Promise<void>;
}

export class SeriesService {
  constructor(private readonly store: SeriesStore) {}

  async season(userId: string): Promise<SeriesProgress> {
    const { today, doneDays } = await this.store.progress(userId);
    return { episodes: episodeStatuses(SEASON_1_EPISODE_IDS, doneDays, today) };
  }

  /** `null` : épisode inconnu. `'locked'` : pas encore ouvert pour cette personne. */
  async complete(userId: string, episodeId: string): Promise<SeriesProgress | 'locked' | null> {
    if (!SEASON_1_EPISODE_IDS.includes(episodeId)) return null;
    const { today, doneDays } = await this.store.progress(userId);
    const episodes = episodeStatuses(SEASON_1_EPISODE_IDS, doneDays, today);
    const status = episodes.find((e) => e.id === episodeId)?.status;
    if (status === 'locked') return 'locked';
    if (status === 'done') return { episodes };
    await this.store.complete(userId, episodeId, today, EPISODE_XP);
    return this.season(userId);
  }
}
