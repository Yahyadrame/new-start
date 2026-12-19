import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { ADMIN_LOOKUP, AdminGuard } from '../../../shared/auth/admin.guard.js';
import { SurprisesService } from '../application/surprises.js';
import { AdminSurprisesController, SurprisesController } from './surprises.controller.js';

const service = {
  today: vi.fn().mockResolvedValue({ surprise: null }),
  all: vi.fn().mockResolvedValue([]),
  create: vi.fn().mockResolvedValue({ id: 'n' }),
  update: vi.fn().mockResolvedValue(undefined),
  remove: vi.fn().mockResolvedValue(undefined),
};
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
const lookup = { isAdmin: async (id: string) => id === 'boss' };
const boss = { Authorization: 'Bearer tok-boss' };
const awa = { Authorization: 'Bearer tok-awa' };
const url = '/admin/surprises/0197c5a0-0000-7000-8000-000000000001';
const body = { expression: 'No worries', meaningFr: 'M', example: 'E', exampleFr: 'F' };

describe('API des expressions du jour', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [SurprisesController, AdminSurprisesController],
      providers: [
        AccessGuard,
        AdminGuard,
        { provide: ACCESS_VERIFIER, useValue: verifier },
        { provide: ADMIN_LOOKUP, useValue: lookup },
        { provide: SurprisesService, useValue: service },
      ],
    }).compile();
    app = mod.createNestApplication();
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });

  it('sert l’expression du jour à un élève connecté seulement', async () => {
    const http = request(app.getHttpServer());
    await http.get('/surprises/today').expect(401);
    await request(app.getHttpServer()).get('/surprises/today').set(awa).expect(200);
  });

  it('réserve la gestion à l’équipe', async () => {
    await request(app.getHttpServer()).get('/admin/surprises').set(awa).expect(403);
  });

  it('liste, crée, modifie et supprime', async () => {
    const http = () => request(app.getHttpServer());
    await http().get('/admin/surprises').set(boss).expect(200);
    await http().post('/admin/surprises').set(boss).send(body).expect(201);
    await http().patch(url).set(boss).send(body).expect(204);
    await http().delete(url).set(boss).expect(204);
    expect(service.create).toHaveBeenCalledWith('boss', body);
  });

  it('refuse un corps incomplet', async () => {
    await request(app.getHttpServer()).post('/admin/surprises').set(boss).send({}).expect(400);
  });
});
