import { afterEach, expect, it, vi } from 'vitest';
import {
  createSurprise,
  deleteSurprise,
  fetchSurprises,
  updateSurprise,
} from './admin-surprises-api';

const input = { expression: 'No worries', meaningFr: 'M', example: 'E', exampleFr: 'F' };
afterEach(() => vi.unstubAllGlobals());

it('lit, crée, modifie et supprime avec le jeton', async () => {
  const f = vi.fn().mockImplementation(() => Promise.resolve(Response.json([])));
  vi.stubGlobal('fetch', f);
  expect(await fetchSurprises('tok')).toEqual([]);
  await createSurprise('tok', input);
  await updateSurprise('tok', 'a', input);
  await deleteSurprise('tok', 'a');
  expect(f.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
    'GET /api/admin/surprises',
    'POST /api/admin/surprises',
    'PATCH /api/admin/surprises/a',
    'DELETE /api/admin/surprises/a',
  ]);
  expect(f.mock.calls[1]?.[1]).toMatchObject({
    body: JSON.stringify(input),
    headers: { authorization: 'Bearer tok', 'content-type': 'application/json' },
  });
});

it('lève une erreur quand l’API refuse', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
  await expect(fetchSurprises('tok')).rejects.toThrow('403');
});
