import type { StatusListItem } from '@newstart/shared';

export class StatusesError extends Error {
  constructor(readonly status: number) {
    super(`statuses ${status}`);
  }
}

/** Les statuts du jour des contacts, ceux pas encore vus en premier. */
export async function fetchStatuses(token: string): Promise<StatusListItem[]> {
  const res = await fetch('/api/statuses', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new StatusesError(res.status);
  return (await res.json()) as StatusListItem[];
}
