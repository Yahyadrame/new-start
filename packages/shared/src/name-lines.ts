/** Réponse de `POST /episodes/:id/name-lines` : les répliques au prénom, déjà dites (NS-403). */
export interface NameLinesReply {
  lines: { text: string; audio: string; mimeType: string }[];
}
