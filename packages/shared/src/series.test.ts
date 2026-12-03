import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EpisodeStepDone, SEASON_1_EPISODE_IDS, SeriesProgress } from './series.js';

describe('série', () => {
  it('liste les mêmes épisodes que content/series/s1', () => {
    const files = readdirSync(new URL('../../../content/series/s1', import.meta.url)).sort();
    expect(SEASON_1_EPISODE_IDS.map((id) => `${id.slice(2)}.json`)).toEqual(files);
  });

  it('valide l’avancement et l’étape terminée', () => {
    const episodes = [{ id: 's1e01', status: 'available' }];
    expect(SeriesProgress.parse({ episodes })).toEqual({ episodes });
    expect(EpisodeStepDone.safeParse({ step: 'done' }).success).toBe(true);
    expect(EpisodeStepDone.safeParse({ step: 'watch' }).success).toBe(false);
  });
});
