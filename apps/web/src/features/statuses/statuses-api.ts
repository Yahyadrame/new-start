import type { AnnouncementItem, StatusListItem } from '@newstart/shared';

export class StatusesError extends Error {
  constructor(readonly status: number) {
    super(`statuses ${status}`);
  }
}

/** Les statuts du jour des contacts, ceux pas encore vus en premier. */
export async function fetchStatuses(token: string): Promise<StatusListItem[]> {
  const res = await fetch('/api/statuses', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new StatusesError(res.status);
  return (await res.json()) as StatusListItem[];
}

/** Note que la personne a vu ce statut ; un échec ne gêne pas la lecture, l'appelant l'ignore. */
export async function markStatusViewed(token: string, postId: string): Promise<void> {
  const res = await fetch(`/api/statuses/${postId}/view`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new StatusesError(res.status);
}

/** Les annonces de l'équipe en cours. */
export async function fetchAnnouncements(token: string): Promise<AnnouncementItem[]> {
  const res = await fetch('/api/announcements', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new StatusesError(res.status);
  return (await res.json()) as AnnouncementItem[];
}
