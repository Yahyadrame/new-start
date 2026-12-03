import type { EpisodeStatus, SeriesProgress } from '@newstart/shared';

export type Statuses = Partial<Record<string, EpisodeStatus>>;

async function statuses(url: string, token: string, init: RequestInit = {}): Promise<Statuses> {
  const res = await fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  });
  if (!res.ok) throw new Error(`series ${res.status}`);
  const { episodes } = (await res.json()) as SeriesProgress;
  return Object.fromEntries(episodes.map((e) => [e.id, e.status]));
}

/** État de chaque épisode de la saison pour la personne connectée. */
export const fetchSeries = (token: string) => statuses('/api/series/s1', token);

/** « J'ai terminé » : rend les états à jour. */
export const completeEpisode = (token: string, id: string) =>
  statuses(`/api/episodes/${id}/progress`, token, {
    method: 'POST',
    body: JSON.stringify({ step: 'done' }),
  });
