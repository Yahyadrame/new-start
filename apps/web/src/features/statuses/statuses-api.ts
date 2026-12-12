import type {
  AnnouncementItem,
  ConversationItem,
  SendMessage,
  StatusListItem,
} from '@newstart/shared';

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

/** Envoie la réponse à un statut dans la discussion avec son contact. */
export async function replyToStatus(
  token: string,
  agentSlug: string,
  message: SendMessage,
): Promise<void> {
  const headers = { authorization: `Bearer ${token}` };
  const list = await fetch('/api/conversations', { headers });
  if (!list.ok) throw new StatusesError(list.status);
  const conversation = ((await list.json()) as ConversationItem[]).find(
    (c) => c.agent.slug === agentSlug,
  );
  if (!conversation) throw new StatusesError(404);
  const res = await fetch(`/api/conversations/${conversation.id}/messages`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify(message),
  });
  if (!res.ok) throw new StatusesError(res.status);
}
