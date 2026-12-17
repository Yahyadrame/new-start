import { ensureSession } from '../../shared/auth/session';

/** Une lecture des chiffres de la console, avec le jeton de la session. */
export async function getStats<T>(path: string): Promise<T> {
  const session = await ensureSession();
  if (!session) throw new Error('session');
  const res = await fetch(`/api/admin/stats/${path}`, {
    headers: { authorization: `Bearer ${session.accessToken}` },
  });
  if (!res.ok) throw new Error(`stats ${res.status}`);
  return (await res.json()) as T;
}
