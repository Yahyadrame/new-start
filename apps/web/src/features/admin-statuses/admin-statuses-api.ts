import type {
  AdminLogItem,
  AdminStatusGenerate,
  AdminStatusesPage,
  AdminStatusesQuery,
  StatusState,
} from '@newstart/shared';

export class AdminStatusesError extends Error {
  constructor(
    readonly status: number,
    /** Le message de l'API, quand elle en donne un (import refusé : ligne et colonne en cause). */
    readonly detail?: string,
  ) {
    super(`admin statuses ${status}`);
  }
}

const auth = (token: string) => ({ authorization: `Bearer ${token}` });

async function check(res: Response): Promise<Response> {
  if (res.ok) return res;
  const body = (await res.json().catch(() => null)) as { message?: string } | null;
  throw new AdminStatusesError(res.status, body?.message);
}

export async function fetchAdminStatuses(
  token: string,
  query: Pick<AdminStatusesQuery, 'state' | 'q' | 'page'>,
): Promise<AdminStatusesPage> {
  const params = new URLSearchParams({ page: String(query.page) });
  if (query.state) params.set('state', query.state);
  if (query.q) params.set('q', query.q);
  const res = await check(await fetch(`/api/admin/statuses?${params}`, { headers: auth(token) }));
  return (await res.json()) as AdminStatusesPage;
}

export async function fetchAdminLog(token: string): Promise<AdminLogItem[]> {
  const res = await check(await fetch('/api/admin/statuses/log', { headers: auth(token) }));
  return (await res.json()) as AdminLogItem[];
}

/** Envoie le texte d'un fichier CSV ; l'API refuse tout le fichier si une ligne est invalide. */
export async function importStatuses(
  token: string,
  csv: string,
): Promise<{ read: number; added: number }> {
  const res = await check(
    await fetch('/api/admin/statuses/import', {
      method: 'POST',
      headers: { ...auth(token), 'content-type': 'text/csv' },
      body: csv,
    }),
  );
  return (await res.json()) as { read: number; added: number };
}

export async function setStatusItemState(
  token: string,
  id: string,
  state: StatusState,
): Promise<void> {
  await check(
    await fetch(`/api/admin/statuses/${id}`, {
      method: 'PATCH',
      headers: { ...auth(token), 'content-type': 'application/json' },
      body: JSON.stringify({ state }),
    }),
  );
}

/** Relecture par lots : le même état pour plusieurs entrées (50 au plus). Rend combien ont changé. */
export async function setStatusItemsState(
  token: string,
  ids: string[],
  state: StatusState,
): Promise<{ updated: number }> {
  const res = await check(
    await fetch('/api/admin/statuses', {
      method: 'PATCH',
      headers: { ...auth(token), 'content-type': 'application/json' },
      body: JSON.stringify({ ids, state }),
    }),
  );
  return (await res.json()) as { updated: number };
}

/** Fait écrire des brouillons par l'IA ; l'API refuse (503, 502) quand l'IA n'est pas disponible. */
export async function generateStatuses(
  token: string,
  input: AdminStatusGenerate,
): Promise<{ asked: number; kept: number; added: number }> {
  const res = await check(
    await fetch('/api/admin/statuses/generate', {
      method: 'POST',
      headers: { ...auth(token), 'content-type': 'application/json' },
      body: JSON.stringify(input),
    }),
  );
  return (await res.json()) as { asked: number; kept: number; added: number };
}
