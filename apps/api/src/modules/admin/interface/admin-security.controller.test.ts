import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCESS_VERIFIER, AccessGuard } from '../../../shared/auth/access.guard.js';
import { ADMIN_LOOKUP, AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AdminJournal } from '../../../shared/journal/admin-journal.js';
import { TwoFactor } from '../../../shared/two-factor/two-factor.js';
import { AdminSecurityController } from './admin-security.controller.js';

const twoFactor = {
  status: vi.fn().mockResolvedValue({ enabled: false, verified: false, required: false }),
  begin: vi.fn().mockResolvedValue({ secret: 'S', otpauthUrl: 'otpauth://x' }),
  confirm: vi.fn().mockResolvedValue(undefined),
  verify: vi.fn().mockResolvedValue(undefined),
  disable: vi.fn().mockResolvedValue(undefined),
};
const journal = { record: vi.fn().mockResolvedValue(undefined) };
// Le compte « boss » est admin mais n'a pas passé son code : le réglage doit rester ouvert.
const lookup = {
  isAdmin: async (id: string) => id === 'boss',
  twoFactorCleared: async () => false,
};
const boss = { Authorization: 'Bearer tok-boss' };
let app: INestApplication;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [AdminSecurityController],
    providers: [
      { provide: TwoFactor, useValue: twoFactor },
      { provide: AdminJournal, useValue: journal },
      { provide: ACCESS_VERIFIER, useValue: { verify: async (t: string) => t.slice(4) } },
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

describe('/admin/security', () => {
  it('refuse un compte ordinaire', async () => {
    const res = await request(app.getHttpServer())
      .get('/admin/security')
      .set({ Authorization: 'Bearer tok-awa' });
    expect(res.status).toBe(403);
    expect(twoFactor.status).not.toHaveBeenCalled();
  });

  it('rend l’état et le secret à un admin qui n’a pas encore passé son code', async () => {
    const http = request(app.getHttpServer());
    expect((await http.get('/admin/security').set(boss)).body).toMatchObject({ enabled: false });
    expect(
      (await request(app.getHttpServer()).post('/admin/security/setup').set(boss)).body,
    ).toEqual({
      secret: 'S',
      otpauthUrl: 'otpauth://x',
    });
  });

  it('active, passe et retire avec un code, et note l’activation et le retrait', async () => {
    const send = (path: string, code: string) =>
      request(app.getHttpServer()).post(`/admin/security/${path}`).set(boss).send({ code });
    expect((await send('confirm', '123456')).status).toBe(204);
    expect((await send('verify', '123456')).status).toBe(204);
    expect((await send('disable', '123456')).status).toBe(204);
    expect(twoFactor.confirm).toHaveBeenCalledWith('boss', '123456');
    expect(journal.record.mock.calls.map((call) => call[2])).toEqual([
      'Double authentification activée',
      'Double authentification retirée',
    ]);
  });

  it('refuse un code mal formé avant de toucher au service', async () => {
    const res = await request(app.getHttpServer())
      .post('/admin/security/verify')
      .set(boss)
      .send({ code: '12' });
    expect(res.status).toBe(400);
    expect(twoFactor.verify).not.toHaveBeenCalled();
  });
});
