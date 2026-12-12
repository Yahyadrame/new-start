import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { ADMIN_LOOKUP, AdminGuard } from '../../../shared/auth/admin.guard.js';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { CSV_LIMIT, useCsvBody } from '../../../shared/http/csv-body.js';
import { AdminStatusesService } from '../application/admin-statuses.js';
import { StatusGenerator } from '../application/status-generator.js';
import { AdminStatusesController } from './admin-statuses.controller.js';

const service = {
  list: vi.fn().mockResolvedValue({ items: [], total: 0, counts: {} }),
  logs: vi.fn().mockResolvedValue([]),
  importCsv: vi.fn().mockResolvedValue({ read: 2, added: 1 }),
  setState: vi.fn().mockResolvedValue(undefined),
  setStates: vi.fn().mockResolvedValue({ updated: 2 }),
};
const generator = { generate: vi.fn().mockResolvedValue({ asked: 5, kept: 4, added: 4 }) };
// « tok-<id> » est un jeton valide ; seul « tok-boss » est administrateur.
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
const lookup = { isAdmin: async (id: string) => id === 'boss' };
const admin = { Authorization: 'Bearer tok-boss' };
const id = '0197c5a0-0000-7000-8000-000000000001';
let app: INestApplication;
beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [AdminStatusesController],
    providers: [
      { provide: AdminStatusesService, useValue: service },
      { provide: StatusGenerator, useValue: generator },
      { provide: ACCESS_VERIFIER, useValue: verifier },
      { provide: ADMIN_LOOKUP, useValue: lookup },
      AccessGuard,
      AdminGuard,
    ],
  }).compile();
  const express = module.createNestApplication<NestExpressApplication>();
  useCsvBody(express);
  app = express;
  await app.init();
});
afterAll(() => app.close());
beforeEach(() => vi.clearAllMocks());

describe('accès', () => {
  it.each([
    ['get', '/admin/statuses'],
    ['get', '/admin/statuses/log'],
    ['post', '/admin/statuses/import'],
    ['post', '/admin/statuses/generate'],
    ['patch', '/admin/statuses'],
    ['patch', `/admin/statuses/${id}`],
  ] as const)('%s %s : 401 sans jeton, 403 pour un compte ordinaire', async (method, url) => {
    const call = () => request(app.getHttpServer())[method](url);
    expect((await call()).status).toBe(401);
    const res = await call().set({ Authorization: 'Bearer tok-awa' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
    expect(service.list).not.toHaveBeenCalled();
    expect(service.importCsv).not.toHaveBeenCalled();
    expect(service.setState).not.toHaveBeenCalled();
    expect(service.setStates).not.toHaveBeenCalled();
  });
});

describe('GET /admin/statuses', () => {
  it('lit la page avec les filtres, la page valant 1 par défaut', async () => {
    const res = await request(app.getHttpServer())
      .get('/admin/statuses?state=DRAFT&q=tip')
      .set(admin);
    expect(res.status).toBe(200);
    expect(service.list).toHaveBeenCalledWith({ state: 'DRAFT', q: 'tip', page: 1 });
  });

  it('refuse un état inconnu (400)', async () => {
    const res = await request(app.getHttpServer()).get('/admin/statuses?state=NOPE').set(admin);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });
});

describe('GET /admin/statuses/log', () => {
  it('rend le journal', async () => {
    const res = await request(app.getHttpServer()).get('/admin/statuses/log').set(admin);
    expect(res.status).toBe(200);
    expect(service.logs).toHaveBeenCalled();
  });
});

describe('POST /admin/statuses/import', () => {
  it('transmet le texte du CSV avec le compte qui importe', async () => {
    const res = await request(app.getHttpServer())
      .post('/admin/statuses/import')
      .set({ ...admin, 'Content-Type': 'text/csv' })
      .send('kind,topic\nTIP,food');
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ read: 2, added: 1 });
    expect(service.importCsv).toHaveBeenCalledWith('boss', 'kind,topic\nTIP,food');
  });
  it('documente la limite de taille', () => {
    expect(CSV_LIMIT).toBe('2mb');
  });
});

describe('PATCH /admin/statuses (lot)', () => {
  it('change l’état du lot et rend le nombre d’entrées touchées', async () => {
    const res = await request(app.getHttpServer())
      .patch('/admin/statuses')
      .set(admin)
      .send({ ids: [id], state: 'APPROVED' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ updated: 2 });
    expect(service.setStates).toHaveBeenCalledWith('boss', [id], 'APPROVED');
  });

  it('refuse un lot vide ou un faux identifiant (400)', async () => {
    const empty = await request(app.getHttpServer())
      .patch('/admin/statuses')
      .set(admin)
      .send({ ids: [], state: 'APPROVED' });
    expect(empty.status).toBe(400);
    const bad = await request(app.getHttpServer())
      .patch('/admin/statuses')
      .set(admin)
      .send({ ids: ['abc'], state: 'APPROVED' });
    expect(bad.status).toBe(400);
    expect(service.setStates).not.toHaveBeenCalled();
  });
});

describe('PATCH /admin/statuses/:id', () => {
  it('change l’état (204)', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/admin/statuses/${id}`)
      .set(admin)
      .send({ state: 'ARCHIVED' });
    expect(res.status).toBe(204);
    expect(service.setState).toHaveBeenCalledWith('boss', id, 'ARCHIVED');
  });

  it('refuse un état inconnu (400) et un identifiant qui n’en est pas un (400)', async () => {
    const bad = await request(app.getHttpServer())
      .patch(`/admin/statuses/${id}`)
      .set(admin)
      .send({ state: 'X' });
    expect(bad.status).toBe(400);
    const badId = await request(app.getHttpServer())
      .patch('/admin/statuses/abc')
      .set(admin)
      .send({ state: 'ARCHIVED' });
    expect(badId.status).toBe(400);
  });
});

describe('POST /admin/statuses/generate', () => {
  const body = { kind: 'WORD', topicSlug: 'tech', level: 'B1', count: 5 };

  it('lance la génération pour un administrateur', async () => {
    const res = await request(app.getHttpServer())
      .post('/admin/statuses/generate')
      .set(admin)
      .send(body);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ asked: 5, kept: 4, added: 4 });
    expect(generator.generate).toHaveBeenCalledWith('boss', body);
  });

  it.each([
    { ...body, count: 21 },
    { ...body, count: 0 },
    { ...body, topicSlug: 'inconnu' },
    { ...body, level: 'Z9' },
  ])('refuse un corps invalide (400)', async (bad) => {
    const res = await request(app.getHttpServer())
      .post('/admin/statuses/generate')
      .set(admin)
      .send(bad);
    expect(res.status).toBe(400);
    expect(generator.generate).not.toHaveBeenCalled();
  });
});
