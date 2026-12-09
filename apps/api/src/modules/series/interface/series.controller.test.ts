import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { NameLinesService } from '../application/name-lines.js';
import { SceneTranslateService } from '../application/scene-translate.js';
import { SceneService } from '../application/scene.js';
import { SeriesService } from '../application/series.js';
import { SeriesController } from './series.controller.js';

const result = { episodes: [{ id: 's1e01', status: 'done' }] };
const season = vi.fn().mockResolvedValue(result);
const complete = vi.fn(async (_u: string, id: string) =>
  id === 's1e01' ? result : id === 's1e02' ? 'locked' : null,
);
const said = { speaker: 'jade', reply: 'Nice!', fix: null };
const sceneReply = vi.fn(async (_u: string, id: string) =>
  id === 's1e01' ? said : id === 's1e02' ? 'locked' : null,
);
const translated = vi.fn(async (_u: string, id: string) =>
  id === 's1e01' ? { text: 'Salut !' } : id === 's1e02' ? 'locked' : null,
);
const nameLines = vi.fn(async (_u: string, id: string) =>
  id === 's1e01' ? { lines: [] } : id === 's1e02' ? 'locked' : null,
);
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
let app: INestApplication;
beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [SeriesController],
    providers: [
      { provide: SeriesService, useValue: { season, complete } },
      { provide: SceneService, useValue: { reply: sceneReply } },
      { provide: SceneTranslateService, useValue: { translate: translated } },
      { provide: NameLinesService, useValue: { lines: nameLines } },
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

describe('scène', () => {
  const body = {
    step: 'act',
    turns: [
      { role: 'ai', text: 'Hi!' },
      { role: 'user', text: 'Hello' },
    ],
  };
  const scene = (id: string, payload: object = body) =>
    request(app.getHttpServer()).post(`/episodes/${id}/scene`).set(auth).send(payload);

  it('rend la réplique du personnage', async () => {
    const res = await scene('s1e01');
    expect([res.status, res.body]).toEqual([200, said]);
    expect(sceneReply).toHaveBeenCalledWith('u1', 's1e01', body);
  });

  it('traduit une phrase de la scène', async () => {
    const send = (id: string, payload: object) =>
      request(app.getHttpServer()).post(`/episodes/${id}/translate`).set(auth).send(payload);
    const ok = await send('s1e01', { text: 'Hi!', to: 'fr' });
    expect([ok.status, ok.body]).toEqual([200, { text: 'Salut !' }]);
    expect(translated).toHaveBeenCalledWith('u1', 's1e01', { text: 'Hi!', to: 'fr' });
    expect((await send('s1e01', { text: 'Hi!', to: 'es' })).status).toBe(400);
    expect((await send('s1e02', { text: 'Hi!', to: 'fr' })).body.code).toBe('EPISODE_LOCKED');
    expect((await send('zzz', { text: 'Hi!', to: 'fr' })).status).toBe(404);
  });

  it('rend 400 si le corps est faux, 403 si fermé, 404 si inconnu', async () => {
    expect((await scene('s1e01', { step: 'act', turns: [] })).status).toBe(400);
    const locked = await scene('s1e02');
    expect([locked.status, locked.body.code]).toEqual([403, 'EPISODE_LOCKED']);
    expect((await scene('zzz')).status).toBe(404);
  });

  it('rend les répliques au prénom (403 si verrouillé, 404 si inconnu)', async () => {
    const post = (id: string) =>
      request(app.getHttpServer()).post(`/episodes/${id}/name-lines`).set(auth);
    const res = await post('s1e01');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ lines: [] });
    expect(nameLines).toHaveBeenCalledWith('u1', 's1e01');
    expect((await post('s1e02')).status).toBe(403);
    expect((await post('zzz')).status).toBe(404);
    expect((await request(app.getHttpServer()).post('/episodes/s1e01/name-lines')).status).toBe(
      401,
    );
  });
});
