import type { SurpriseInput, SurpriseItem } from '@newstart/shared';

async function send(token: string, path = '', method = 'GET', body?: SurpriseInput) {
  const res = await fetch(`/api/admin/surprises${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) throw new Error(`surprises ${res.status}`);
  return res;
}

export const fetchSurprises = async (token: string) =>
  (await (await send(token)).json()) as SurpriseItem[];
export const createSurprise = (token: string, input: SurpriseInput) =>
  send(token, '', 'POST', input);
export const updateSurprise = (token: string, id: string, input: SurpriseInput) =>
  send(token, `/${id}`, 'PATCH', input);
export const deleteSurprise = (token: string, id: string) => send(token, `/${id}`, 'DELETE');
