import type { EpisodeStatus } from '@newstart/shared';

/**
 * Le premier épisode est ouvert ; chaque suivant s'ouvre le lendemain du jour où le précédent
 * a été terminé. `doneDays` : jour local (`AAAA-MM-JJ`) de fin, par épisode.
 */
export function episodeStatuses(
  ids: readonly string[],
  doneDays: ReadonlyMap<string, string>,
  today: string,
): { id: string; status: EpisodeStatus }[] {
  return ids.map((id, i) => {
    if (doneDays.has(id)) return { id, status: 'done' };
    const previous = i === 0 ? '' : doneDays.get(ids[i - 1] as string);
    const open = previous !== undefined && previous < today;
    return { id, status: open ? 'available' : 'locked' };
  });
}
