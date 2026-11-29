import type { ChatBackground } from '@newstart/shared';

/** Lit le fond de conversation choisi sur le compte. */
export async function getChatBackground(token: string): Promise<ChatBackground> {
  const res = await fetch('/api/me', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`me ${res.status}`);
  return ((await res.json()) as { chatBackground: ChatBackground }).chatBackground;
}

/** Enregistre le fond choisi depuis la conversation (le Profil passe par son propre PATCH). */
export async function saveChatBackground(token: string, chatBackground: ChatBackground) {
  const res = await fetch('/api/me', {
    method: 'PATCH',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ chatBackground }),
  });
  if (!res.ok) throw new Error(`me ${res.status}`);
}
