import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaVoiceStore } from './prisma-voice.store.js';

function fake() {
  const db = { user: { findUnique: vi.fn(), updateMany: vi.fn() } };
  return { db, store: new PrismaVoiceStore(db as unknown as PrismaService) };
}

describe('PrismaVoiceStore', () => {
  it('lit le consentement : date posée = accepté', async () => {
    const { db, store } = fake();
    db.user.findUnique.mockResolvedValueOnce({ voiceConsentAt: new Date() });
    expect(await store.hasConsent('u')).toBe(true);
    db.user.findUnique.mockResolvedValueOnce({ voiceConsentAt: null });
    expect(await store.hasConsent('u')).toBe(false);
    db.user.findUnique.mockResolvedValueOnce(null);
    expect(await store.hasConsent('u')).toBe(false);
  });

  it('pose la date une seule fois à l’accord', async () => {
    const { db, store } = fake();
    await store.setConsent('u', true);
    const call = db.user.updateMany.mock.calls[0]?.[0];
    expect(call.where).toEqual({ id: 'u', voiceConsentAt: null });
    expect(call.data.voiceConsentAt).toBeInstanceOf(Date);
  });

  it('efface la date au retrait', async () => {
    const { db, store } = fake();
    await store.setConsent('u', false);
    expect(db.user.updateMany.mock.calls[0]?.[0]).toEqual({
      where: { id: 'u', voiceConsentAt: { not: null } },
      data: { voiceConsentAt: null },
    });
  });

  it('lit et écrit l’accord photos dans sa propre colonne, sans toucher aux vocaux', async () => {
    const { db, store } = fake();
    db.user.findUnique.mockResolvedValueOnce({ photoConsentAt: new Date() });
    expect(await store.hasConsent('u', 'photo')).toBe(true);
    expect(db.user.findUnique.mock.calls[0]?.[0].select).toEqual({ photoConsentAt: true });

    await store.setConsent('u', true, 'photo');
    const given = db.user.updateMany.mock.calls[0]?.[0];
    expect(given.where).toEqual({ id: 'u', photoConsentAt: null });
    expect(given.data).toEqual({ photoConsentAt: expect.any(Date) });

    await store.setConsent('u', false, 'photo');
    expect(db.user.updateMany.mock.calls[1]?.[0]).toEqual({
      where: { id: 'u', photoConsentAt: { not: null } },
      data: { photoConsentAt: null },
    });
  });
});

describe('PrismaVoiceStore.birthYear', () => {
  it('lit l’année de naissance', async () => {
    const { db, store } = fake();
    db.user.findUnique.mockResolvedValueOnce({ birthYear: 1990 });
    expect(await store.birthYear('u')).toBe(1990);
    db.user.findUnique.mockResolvedValueOnce(null);
    expect(await store.birthYear('u')).toBeUndefined();
  });
});
