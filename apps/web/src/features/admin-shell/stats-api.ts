import { ensureSession } from '../../shared/auth/session';

/** Une réponse d'erreur de l'API, avec son code stable (`TWO_FACTOR_SETUP`, `NOT_FOUND`…). */
export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
  ) {
    super(`admin ${status}`);
  }
}

/** Une lecture de l'API d'administration, avec le jeton de la session. */
export async function getAdmin<T>(path: string): Promise<T> {
  const session = await ensureSession();
  if (!session) throw new Error('session');
  const res = await fetch(`/api/admin/${path}`, {
    headers: { authorization: `Bearer ${session.accessToken}` },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string } | null;
    throw new AdminApiError(res.status, body?.code ?? null);
  }
  return (await res.json()) as T;
}

/** Un envoi à l'API d'administration. Rend le code d'erreur de l'API, ou null si tout va bien. */
export async function sendAdmin<T = null>(
  method: 'POST' | 'PATCH' | 'PUT',
  path: string,
  body?: object,
): Promise<{ data: T; error: null } | { data: null; error: string }> {
  const session = await ensureSession();
  if (!session) return { data: null, error: 'session' };
  const res = await fetch(`/api/admin/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${session.accessToken}`,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  const json = text ? (JSON.parse(text) as { code?: string }) : null;
  return res.ok
    ? { data: json as T, error: null }
    : { data: null, error: json?.code ?? `http ${res.status}` };
}

export const putAdmin = <T = null>(path: string, body?: object) => sendAdmin<T>('PUT', path, body);

export const postAdmin = <T = null>(path: string, body?: object) =>
  sendAdmin<T>('POST', path, body);

/** Les chiffres : `GET /admin/stats/…`. */
export const getStats = <T>(path: string) => getAdmin<T>(`stats/${path}`);
