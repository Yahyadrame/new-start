import { describe, expect, it } from 'vitest';
import {
  adminStatusGenerate,
  announcementInput,
  ADMIN_PAGE_SIZE,
  adminStatusBatch,
  adminStatusesQuery,
  adminStatusState,
  statusItemSchema,
} from './statuses.js';

const row = {
  kind: 'WORD',
  topicSlug: '',
  agentSlug: '',
  level: '',
  headline: ' Word of the day ',
  bodyEn: 'Cozy: warm and comfortable.',
  bodyFr: 'Cozy : douillet.',
};

describe('statusItemSchema', () => {
  it('lit les cases vides comme « pour tous » et retire les espaces', () => {
    expect(statusItemSchema.parse(row)).toMatchObject({
      topicSlug: null,
      agentSlug: null,
      level: null,
      headline: 'Word of the day',
    });
  });

  it('refuse un type, un niveau ou un texte invalide', () => {
    for (const bad of [
      { kind: 'AD' },
      { level: 'Z9' },
      { bodyEn: ' ' },
      { bodyFr: 'a'.repeat(281) },
    ])
      expect(statusItemSchema.safeParse({ ...row, ...bad }).success).toBe(false);
  });
});

describe('adminStatusesQuery', () => {
  it('met la page à 1 par défaut et lit la page en nombre', () => {
    expect(adminStatusesQuery.parse({})).toEqual({ page: 1 });
    expect(adminStatusesQuery.parse({ page: '3', state: 'DRAFT', q: ' tip ' })).toEqual({
      page: 3,
      state: 'DRAFT',
      q: 'tip',
    });
  });

  it('refuse un état inconnu, une page nulle ou une recherche trop longue', () => {
    expect(adminStatusesQuery.safeParse({ state: 'NOPE' }).success).toBe(false);
    expect(adminStatusesQuery.safeParse({ page: '0' }).success).toBe(false);
    expect(adminStatusesQuery.safeParse({ q: 'x'.repeat(81) }).success).toBe(false);
  });
});

describe('adminStatusState', () => {
  it('accepte les trois états et rien d’autre', () => {
    for (const state of ['DRAFT', 'APPROVED', 'ARCHIVED']) {
      expect(adminStatusState.safeParse({ state }).success).toBe(true);
    }
    expect(adminStatusState.safeParse({ state: 'DELETED' }).success).toBe(false);
  });
});

describe('adminStatusBatch', () => {
  const id = '0197c5a0-0000-7000-8000-000000000001';

  it('accepte de 1 à une page d’identifiants', () => {
    expect(adminStatusBatch.safeParse({ ids: [id], state: 'APPROVED' }).success).toBe(true);
    expect(
      adminStatusBatch.safeParse({ ids: Array(ADMIN_PAGE_SIZE).fill(id), state: 'ARCHIVED' })
        .success,
    ).toBe(true);
  });

  it('refuse une liste vide, trop longue, un faux identifiant ou un état inconnu', () => {
    expect(adminStatusBatch.safeParse({ ids: [], state: 'APPROVED' }).success).toBe(false);
    expect(
      adminStatusBatch.safeParse({ ids: Array(ADMIN_PAGE_SIZE + 1).fill(id), state: 'APPROVED' })
        .success,
    ).toBe(false);
    expect(adminStatusBatch.safeParse({ ids: ['abc'], state: 'APPROVED' }).success).toBe(false);
    expect(adminStatusBatch.safeParse({ ids: [id], state: 'X' }).success).toBe(false);
  });
});

describe('announcementInput', () => {
  it('accepte un titre, un texte et une fin facultative', () => {
    expect(announcementInput.safeParse({ title: 'Salut', body: 'Texte' }).success).toBe(true);
    expect(
      announcementInput.safeParse({ title: 'S', body: 'T', endsAt: '2027-01-01T00:00:00Z' })
        .success,
    ).toBe(true);
    expect(announcementInput.safeParse({ title: 'S', body: 'T', endsAt: null }).success).toBe(true);
  });

  it('refuse un titre vide, un texte trop long ou une date invalide', () => {
    expect(announcementInput.safeParse({ title: ' ', body: 'T' }).success).toBe(false);
    expect(announcementInput.safeParse({ title: 'S', body: 'x'.repeat(281) }).success).toBe(false);
    expect(announcementInput.safeParse({ title: 'S', body: 'T', endsAt: 'demain' }).success).toBe(
      false,
    );
  });
});

describe('adminStatusGenerate', () => {
  const ok = { kind: 'WORD', topicSlug: 'tech', level: 'B1', count: 20 };

  it('accepte un thème du catalogue ou aucun thème, jusqu’à 20 brouillons', () => {
    expect(adminStatusGenerate.safeParse(ok).success).toBe(true);
    expect(adminStatusGenerate.safeParse({ ...ok, topicSlug: null }).success).toBe(true);
  });

  it('refuse un thème inconnu, un niveau inconnu ou un nombre hors limites', () => {
    expect(adminStatusGenerate.safeParse({ ...ok, topicSlug: 'zzz' }).success).toBe(false);
    expect(adminStatusGenerate.safeParse({ ...ok, level: 'Z9' }).success).toBe(false);
    expect(adminStatusGenerate.safeParse({ ...ok, count: 21 }).success).toBe(false);
    expect(adminStatusGenerate.safeParse({ ...ok, count: 0 }).success).toBe(false);
  });
});

describe('announcementInput : canaux et bouton', () => {
  const base = { title: 'T', body: 'B' };
  it('accepte des canaux connus et un bouton vers une page de l’appli', () => {
    const parsed = announcementInput.parse({
      ...base,
      channels: ['banner'],
      button: { label: 'Jouer', path: '/games?x=1' },
    });
    expect(parsed.channels).toEqual(['banner']);
  });
  it('refuse un canal inconnu, aucun canal, et un bouton vers l’extérieur', () => {
    expect(announcementInput.safeParse({ ...base, channels: ['sms'] }).success).toBe(false);
    expect(announcementInput.safeParse({ ...base, channels: [] }).success).toBe(false);
    for (const path of ['https://x.sn', '//x.sn', 'games', 'javascript:alert(1)']) {
      expect(announcementInput.safeParse({ ...base, button: { label: 'Go', path } }).success).toBe(
        false,
      );
    }
  });
});
