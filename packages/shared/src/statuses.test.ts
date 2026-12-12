import { describe, expect, it } from 'vitest';
import { adminStatusesQuery, adminStatusState, statusItemSchema } from './statuses.js';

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
