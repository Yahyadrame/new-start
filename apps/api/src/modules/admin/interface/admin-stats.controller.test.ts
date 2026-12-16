import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { ADMIN_LOOKUP, AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AdminStatsService } from '../application/admin-stats.js';
import { AdminStatsController } from './admin-stats.controller.js';

const service = {
  overview: vi.fn().mockResolvedValue({ users: 1 }),
  daily: vi.fn().mockResolvedValue([]),
  retention: vi.fn().mockResolvedValue({ weeks: [] }),
  breakdown: vi.fn().mockResolvedValue({ levels: {} }),
};
const verifier = { verify: async (t: string) => (t.startsWith('tok-') ? t.slice(4) : null) };
const lookup = { isAdmin: async (id: string) => id === 'boss' };
const admin = { Authorization: 'Bearer tok-boss' };
let app: INestApplication;
beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [AdminStatsController],
    providers: [
      { provide: AdminStatsService, useValue: service },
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

describe('/admin/stats', () => {
  it.each(['overview', 'daily', 'retention', 'breakdown'].map((name) => `/admin/stats/${name}`))(
    'protège %s',
    async (url) => {
      await request(app.getHttpServer()).get(url).expect(401);
      await request(app.getHttpServer())
        .get(url)
        .set('Authorization', 'Bearer tok-ami')
        .expect(403);
    },
  );

  it('rend la vue d’ensemble et les séries, période validée', async () => {
    const http = request(app.getHttpServer());
    await http.get('/admin/stats/overview').set(admin).expect(200, { users: 1 });
    await request(app.getHttpServer()).get('/admin/stats/daily?days=14').set(admin).expect(200, []);
    expect(service.daily).toHaveBeenCalledWith(14);
    await request(app.getHttpServer()).get('/admin/stats/daily?days=999').set(admin).expect(400);
  });

  it('rend la rétention (période validée) et les répartitions', async () => {
    const http = () => request(app.getHttpServer());
    await http().get('/admin/stats/retention').set(admin).expect(200, { weeks: [] });
    expect(service.retention).toHaveBeenCalledWith(30);
    await http().get('/admin/stats/retention?days=0').set(admin).expect(400);
    await http().get('/admin/stats/breakdown').set(admin).expect(200, { levels: {} });
  });
});
