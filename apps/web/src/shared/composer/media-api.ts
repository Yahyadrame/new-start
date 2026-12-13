import type { MessageItem, VoiceAvailability } from '@newstart/shared';
import { voicePeaks } from './voice-peaks';

export class ChatsError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`conversations ${status}`);
  }
}

/**
 * Envoie une photo ou un vocal en octets bruts, un vocal avec son onde.
 * Renvoyer le même `clientId` ne crée pas un second message.
 */
export async function sendMedia(
  token: string,
  conversationId: string,
  clientId: string,
  file: Blob,
  /** La durée d'un vocal ; une photo n'en a pas. */
  seconds?: number,
  /** Le statut auquel le fichier répond. */
  statusPostId?: string,
): Promise<MessageItem> {
  const length = seconds ? `&seconds=${seconds}` : '';
  const peaks = seconds ? await voicePeaks(file) : undefined;
  const wave = peaks ? `&peaks=${peaks.join(',')}` : '';
  const url = `/api/conversations/${conversationId}/media?clientId=${clientId}${length}${wave}${statusPostId ? `&statusPostId=${statusPostId}` : ''}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': file.type },
    body: file,
  });
  return sentMessage(res);
}

/** La réponse d'un envoi : le message enregistré, ou l'erreur avec le code de l'API. */
export async function sentMessage(res: Response): Promise<MessageItem> {
  if (!res.ok) {
    // Deux 429 existent : la limite du jour (USAGE_LIMIT) et la limite de débit (RATE_LIMITED).
    const err = (await res.json().catch(() => null)) as { code?: string } | null;
    throw new ChatsError(res.status, err?.code);
  }
  return (await res.json()) as MessageItem;
}

/** Dit si le micro peut servir aux vocaux, et sinon pourquoi. */
export async function getVoiceAvailability(token: string): Promise<VoiceAvailability> {
  const res = await fetch('/api/conversations/voice-availability', {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new ChatsError(res.status);
  return (await res.json()) as VoiceAvailability;
}
