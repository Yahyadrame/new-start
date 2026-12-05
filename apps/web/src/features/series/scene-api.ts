import type { SceneReply, SceneRequest } from '@newstart/shared';

export class SceneError extends Error {
  constructor(readonly status: number) {
    super(`scene ${status}`);
  }
}

/** Envoie toute la scène : l'API rend la réplique suivante et ne garde rien (NS-403). */
export async function sendScene(
  token: string,
  id: string,
  request: SceneRequest,
): Promise<SceneReply> {
  const res = await fetch(`/api/episodes/${id}/scene`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new SceneError(res.status);
  return (await res.json()) as SceneReply;
}
