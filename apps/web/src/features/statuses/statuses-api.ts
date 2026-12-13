import type {
  AnnouncementItem,
  ConversationItem,
  SendMessage,
  StatusListItem,
} from '@newstart/shared';
import { sendMedia } from '../../shared/composer/media-api';

export class StatusesError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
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

/** Ce qu'on peut répondre à un statut, comme dans la discussion. */
export type StatusReplyContent =
  | { text: string; sticker?: SendMessage['sticker'] }
  | { photo: Blob }
  | { voice: Blob; seconds: number };

/** Envoie la réponse dans la discussion du contact, avec le statut cité. */
export async function replyToStatus(
  token: string,
  agentSlug: string,
  statusPostId: string,
  clientId: string,
  content: StatusReplyContent,
): Promise<void> {
  const headers = { authorization: `Bearer ${token}` };
  const list = await fetch('/api/conversations', { headers });
  if (!list.ok) throw new StatusesError(list.status);
  const conversation = ((await list.json()) as ConversationItem[]).find(
    (c) => c.agent.slug === agentSlug,
  );
  if (!conversation) throw new StatusesError(404);
  if (!('text' in content)) {
    const [file, seconds] =
      'voice' in content ? [content.voice, content.seconds] : [content.photo, undefined];
    await sendMedia(token, conversation.id, clientId, file, seconds, statusPostId);
    return;
  }
  const res = await fetch(`/api/conversations/${conversation.id}/messages`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ clientId, statusPostId, ...content }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { code?: string } | null;
    throw new StatusesError(res.status, err?.code);
  }
}
