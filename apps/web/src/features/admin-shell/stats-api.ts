import { ensureSession } from '../../shared/auth/session';

/** Une lecture de l'API d'administration, avec le jeton de la session. */
export async function getAdmin<T>(path: string): Promise<T> {
  const session = await ensureSession();
  if (!session) throw new Error('session');
  const res = await fetch(`/api/admin/${path}`, {
    headers: { authorization: `Bearer ${session.accessToken}` },
  });
  if (!res.ok) throw new Error(`admin ${res.status}`);
  return (await res.json()) as T;
}

/** Les chiffres : `GET /admin/stats/…`. */
export const getStats = <T>(path: string) => getAdmin<T>(`stats/${path}`);
