import { describe, expect, it } from 'vitest';
import { adminUsersQuery } from './admin-users.js';

describe('adminUsersQuery', () => {
  it('accepte une recherche, un curseur, ou rien', () => {
    expect(adminUsersQuery.parse({})).toEqual({});
    expect(adminUsersQuery.parse({ q: '  awa@example.test ' })).toEqual({ q: 'awa@example.test' });
  });

  it('refuse une recherche vide, trop longue, ou un curseur mal formé', () => {
    expect(adminUsersQuery.safeParse({ q: '   ' }).success).toBe(false);
    expect(adminUsersQuery.safeParse({ q: 'a'.repeat(121) }).success).toBe(false);
    expect(adminUsersQuery.safeParse({ cursor: 'x' }).success).toBe(false);
  });
});
