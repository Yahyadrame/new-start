import { describe, expect, it } from 'vitest';
import { statusItemSchema } from './statuses.js';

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
