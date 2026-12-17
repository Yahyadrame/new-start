import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { ADMIN_LOOKUP, AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AnnouncementsService } from '../application/announcements.js';
import {
  AdminAnnouncementsController,
  AnnouncementsController,
} from './announcements.controller.js';

const service = {
  active: vi.fn().mockResolvedValue([{ id: 'a' }]),
  all: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }]),
  create: vi.fn().mockResolvedValue({ id: 'n' }),
  remove: vi.fn().mockResolvedValue(undefined),
  update: vi.fn().mockResolvedValue(undefined),
};
Object.assign(service, {
  feed: vi.fn().mockResolvedValue({ items: [], unread: 0 }),
  markRead: vi.fn().mockResolvedValue(undefined),
  banner: vi.fn().mockResolvedValue(null),
  view: vi.fn().mockResolvedValue(undefined),
});
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
const lookup = { isAdmin: async (id: string) => id === 'boss' };
const boss = { Authorization: 'Bearer tok-boss' };
const awa = { Authorization: 'Bearer tok-awa' };
const id = '0197c5a0-0000-7000-8000-000000000001';
let app: INestApplication;
beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [AnnouncementsController, AdminAnnouncementsController],
    providers: [
      { provide: AnnouncementsService, useValue: service },
      { provide: ACCESS_VERIFIER, useValue: verifier },
      { provide: ADMIN_LOOKUP, useValue: lookup },
      AccessGuard,
      AdminGuard,
    ],
  }).compile();
  app = module.createNestApplication();
  await app.init();
});
afterAll(() => app.close());
beforeEach(() => vi.clearAllMocks());

describe('GET /announcements', () => {
  it('401 sans jeton, la liste pour un compte ordinaire', async () => {
    expect((await request(app.getHttpServer()).get('/announcements')).status).toBe(401);
    const res = await request(app.getHttpServer()).get('/announcements').set(awa);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 'a' }]);
  });
});

describe('fil du compte officiel', () => {
  const extra = service as typeof service & Record<'feed' | 'markRead', ReturnType<typeof vi.fn>>;

  it('401 sans jeton', async () => {
    expect((await request(app.getHttpServer()).get('/announcements/feed')).status).toBe(401);
    expect((await request(app.getHttpServer()).post('/announcements/read')).status).toBe(401);
  });

  it('rend le fil et le marque comme lu pour la personne connectée', async () => {
    const res = await request(app.getHttpServer()).get('/announcements/feed').set(awa);
    expect(res.body).toEqual({ items: [], unread: 0 });
    expect(extra.feed).toHaveBeenCalledWith('awa');
    expect((await request(app.getHttpServer()).post('/announcements/read').set(awa)).status).toBe(
      204,
    );
    expect(extra.markRead).toHaveBeenCalledWith('awa');
  });
});

describe('bannière et vues', () => {
  it('401 sans jeton ; sinon rend la bannière et compte la vue', async () => {
    expect((await request(app.getHttpServer()).get('/announcements/banner')).status).toBe(401);
    expect((await request(app.getHttpServer()).get('/announcements/banner').set(awa)).status).toBe(
      200,
    );
    expect(
      (await request(app.getHttpServer()).post(`/announcements/${id}/view`).set(awa)).status,
    ).toBe(204);
    expect(
      (service as unknown as Record<string, ReturnType<typeof vi.fn>>).view,
    ).toHaveBeenCalledWith('awa', id);
    expect(
      (await request(app.getHttpServer()).post('/announcements/pas-un-uuid/view').set(awa)).status,
    ).toBe(400);
  });
});

describe('/admin/announcements', () => {
  it.each([
    ['get', '/admin/announcements'],
    ['post', '/admin/announcements'],
    ['delete', `/admin/announcements/${id}`],
    ['patch', `/admin/announcements/${id}`],
  ] as const)('%s %s : 403 pour un compte ordinaire', async (method, url) => {
    const res = await request(app.getHttpServer())[method](url).set(awa);
    expect(res.status).toBe(403);
    expect(service.create).not.toHaveBeenCalled();
    expect(service.remove).not.toHaveBeenCalled();
  });

  it('liste, crée et supprime pour un administrateur', async () => {
    expect(
      (await request(app.getHttpServer()).get('/admin/announcements').set(boss)).body,
    ).toHaveLength(2);
    const created = await request(app.getHttpServer())
      .post('/admin/announcements')
      .set(boss)
      .send({ title: 'Salut', body: 'Nouvelle série', endsAt: '2999-01-01T00:00:00Z' });
    expect(created.status).toBe(201);
    expect(service.create).toHaveBeenCalledWith('boss', {
      title: 'Salut',
      body: 'Nouvelle série',
      endsAt: '2999-01-01T00:00:00Z',
    });
    expect(
      (await request(app.getHttpServer()).delete(`/admin/announcements/${id}`).set(boss)).status,
    ).toBe(204);
    expect(service.remove).toHaveBeenCalledWith('boss', id);
  });

  it('modifie pour un administrateur, 400 si le corps est invalide', async () => {
    const body = { title: 'Salut', body: 'Corrigée', startsAt: '2999-01-01T00:00:00Z' };
    const url = `/admin/announcements/${id}`;
    expect((await request(app.getHttpServer()).patch(url).set(boss).send(body)).status).toBe(204);
    expect(service.update).toHaveBeenCalledWith('boss', id, body);
    expect((await request(app.getHttpServer()).patch(url).set(boss).send({})).status).toBe(400);
  });

  it('400 si le titre est vide, 400 si l’id n’est pas un uuid', async () => {
    const bad = await request(app.getHttpServer())
      .post('/admin/announcements')
      .set(boss)
      .send({ title: '', body: 'x' });
    expect(bad.status).toBe(400);
    expect(
      (await request(app.getHttpServer()).delete('/admin/announcements/nope').set(boss)).status,
    ).toBe(400);
    expect(service.create).not.toHaveBeenCalled();
  });
});
