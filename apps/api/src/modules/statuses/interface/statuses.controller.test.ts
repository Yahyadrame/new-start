import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { StatusesService } from '../application/statuses.js';
import { StatusesController } from './statuses.controller.js';

const list = vi.fn().mockResolvedValue([{ postId: 'p1' }]);
const markViewed = vi.fn().mockResolvedValue(undefined);
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
const auth = { Authorization: 'Bearer tok-u1' };
const id = '0197c5a0-0000-7000-8000-000000000001';
let app: INestApplication;
beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [StatusesController],
    providers: [
      { provide: StatusesService, useValue: { list, markViewed } },
      { provide: ACCESS_VERIFIER, useValue: verifier },
      AccessGuard,
    ],
  }).compile();
  app = module.createNestApplication();
  await app.init();
});
afterAll(() => app.close());

describe('GET /statuses', () => {
  it('refuse sans jeton (401)', async () => {
    expect((await request(app.getHttpServer()).get('/statuses')).status).toBe(401);
  });

  it('rend les statuts de la personne connectée', async () => {
    const res = await request(app.getHttpServer()).get('/statuses').set(auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ postId: 'p1' }]);
    expect(list).toHaveBeenCalledWith('u1');
  });
});

describe('POST /statuses/:postId/view', () => {
  it('refuse sans jeton (401)', async () => {
    expect((await request(app.getHttpServer()).post(`/statuses/${id}/view`)).status).toBe(401);
  });

  it('note le « vu » (204)', async () => {
    const res = await request(app.getHttpServer()).post(`/statuses/${id}/view`).set(auth);
    expect(res.status).toBe(204);
    expect(markViewed).toHaveBeenCalledWith('u1', id);
  });

  it("refuse un identifiant qui n'en est pas un (400)", async () => {
    const res = await request(app.getHttpServer()).post('/statuses/abc/view').set(auth);
    expect(res.status).toBe(400);
  });
});
