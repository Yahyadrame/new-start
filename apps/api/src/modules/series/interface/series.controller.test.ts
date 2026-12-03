import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { SeriesService } from '../application/series.js';
import { SeriesController } from './series.controller.js';

const result = { episodes: [{ id: 's1e01', status: 'done' }] };
const season = vi.fn().mockResolvedValue(result);
const complete = vi.fn(async (_u: string, id: string) =>
  id === 's1e01' ? result : id === 's1e02' ? 'locked' : null,
);
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
let app: INestApplication;
beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [SeriesController],
    providers: [
      { provide: SeriesService, useValue: { season, complete } },
      { provide: ACCESS_VERIFIER, useValue: verifier },
      AccessGuard,
    ],
  }).compile();
  app = module.createNestApplication();
  await app.init();
});
afterAll(() => app.close());

const auth = { Authorization: 'Bearer tok-u1' };
const get = (path: string) => request(app.getHttpServer()).get(path).set(auth);
const done = (id: string, body: object = { step: 'done' }) =>
  request(app.getHttpServer()).post(`/episodes/${id}/progress`).set(auth).send(body);

describe('série', () => {
  it('refuse sans jeton (401)', async () => {
    expect((await request(app.getHttpServer()).get('/series/s1')).status).toBe(401);
  });

  it('rend la saison 1 et refuse les autres (404)', async () => {
    expect((await get('/series/s1')).body).toEqual(result);
    expect(season).toHaveBeenCalledWith('u1');
    expect((await get('/series/s2')).status).toBe(404);
  });

  it('termine un épisode', async () => {
    const res = await done('s1e01');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(result);
    expect(complete).toHaveBeenCalledWith('u1', 's1e01');
  });

  it('rend 403 si verrouillé, 404 si inconnu, 400 si l’étape est fausse', async () => {
    const locked = await done('s1e02');
    expect([locked.status, locked.body.code]).toEqual([403, 'EPISODE_LOCKED']);
    expect((await done('zzz')).status).toBe(404);
    expect((await done('s1e01', { step: 'watch' })).status).toBe(400);
  });
});
