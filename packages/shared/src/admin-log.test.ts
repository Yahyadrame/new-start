import { describe, expect, it } from 'vitest';
import { adminLogQuery } from './admin-log.js';

describe('adminLogQuery', () => {
  it('accepte un filtre et un curseur, ou rien', () => {
    expect(adminLogQuery.parse({})).toEqual({});
    expect(adminLogQuery.parse({ action: 'account' })).toEqual({ action: 'account' });
  });

  it('refuse une action inconnue ou un curseur mal formé', () => {
    expect(adminLogQuery.safeParse({ action: 'autre' }).success).toBe(false);
    expect(adminLogQuery.safeParse({ cursor: '12' }).success).toBe(false);
  });
});
