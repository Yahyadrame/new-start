import type { Session } from './session';

// Par onglet : une appli rouverte ou une nouvelle connexion repart de la console.
const KEY = 'ns:app-visit';

export const rememberAppVisit = (userId: string) => sessionStorage.setItem(KEY, userId);
export const forgetAppVisit = () => sessionStorage.removeItem(KEY);

/** Vrai quand un administrateur doit arriver dans la console au lieu de l'appli des élèves. */
export async function shouldOpenAdmin(session: {
  accessToken: Session['accessToken'];
  user: Pick<Session['user'], 'id'>;
}): Promise<boolean> {
  if (sessionStorage.getItem(KEY) === session.user.id) return false;
  try {
    const res = await fetch('/api/me', {
      headers: { authorization: `Bearer ${session.accessToken}` },
    });
    if (!res.ok) return false;
    const { role } = (await res.json()) as { role?: string };
    rememberAppVisit(session.user.id);
    return role === 'ADMIN';
  } catch {
    return false;
  }
}
