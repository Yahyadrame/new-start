import type { NameLinesReply } from '@newstart/shared';

// Texte (avec le prénom) → son prêt à jouer. Vidé à chaque épisode : le prénom est personnel.
const ready = new Map<string, string>();

/** Le son préparé pour ce texte, s'il existe. */
export const nameRecording = (text: string) => ready.get(text);

function clear() {
  for (const url of ready.values()) URL.revokeObjectURL(url);
  ready.clear();
}

/** Prépare les répliques au prénom d'un épisode. Sans réponse, la voix du téléphone les dit. */
export async function prepareNameLines(token: string, id: string): Promise<void> {
  clear();
  const res = await fetch(`/api/episodes/${id}/name-lines`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  }).catch(() => null);
  if (!res?.ok) return;
  const { lines = [] } = (await res.json()) as Partial<NameLinesReply>;
  for (const { text, audio, mimeType } of lines) {
    const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
    ready.set(text, URL.createObjectURL(new Blob([bytes], { type: mimeType })));
  }
}
