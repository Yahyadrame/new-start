import { describe, expect, it } from 'vitest';
import { adminAgentPatch } from './admin-agents.js';

describe('adminAgentPatch', () => {
  it('veut un booléen', () => {
    expect(adminAgentPatch.parse({ isActive: false })).toEqual({ isActive: false });
    expect(adminAgentPatch.safeParse({ isActive: 'oui' }).success).toBe(false);
    expect(adminAgentPatch.safeParse({}).success).toBe(false);
  });
});
