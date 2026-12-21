import { describe, expect, it, vi } from 'vitest';
import { SurprisesService, type SurprisesStore } from './surprises.js';

const input = { expression: 'No worries', meaningFr: 'M', example: 'E', exampleFr: 'F' };
const store = () =>
  ({
    all: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }]),
    create: vi.fn().mockResolvedValue({ id: 'n' }),
    update: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue('Old'),
  }) satisfies SurprisesStore;
const journal = { record: vi.fn().mockResolvedValue(undefined) };

describe('SurprisesService', () => {
  it('donne une expression par jour, en boucle', async () => {
    const svc = new SurprisesService(store(), journal);
    const on = async (day: string) => (await svc.today(new Date(day))).surprise?.id;
    expect(await on('1970-01-01T00:00:00Z')).toBe('a');
    expect(await on('1970-01-01T23:59:00Z')).toBe('a');
    expect(await on('1970-01-02T00:00:00Z')).toBe('b');
    expect(await on('1970-01-03T00:00:00Z')).toBe('a');
  });

  it('rend null quand la liste est vide', async () => {
    const s = store();
    s.all.mockResolvedValue([]);
    expect(await new SurprisesService(s, journal).today()).toEqual({ surprise: null });
  });

  it('rend toute la liste', async () => {
    expect(await new SurprisesService(store(), journal).all()).toHaveLength(2);
  });

  it('note chaque action au journal', async () => {
    journal.record.mockClear();
    const svc = new SurprisesService(store(), journal);
    await svc.create('boss', input);
    await svc.update('boss', 'x', input);
    await svc.remove('boss', 'x');
    expect(journal.record.mock.calls.map((c) => c[2])).toEqual([
      'Expression « No worries » ajoutée',
      'Expression « No worries » modifiée',
      'Expression « Old » supprimée',
    ]);
  });

  it('répond 404 quand l’expression n’existe pas', async () => {
    const s = store();
    s.update.mockResolvedValue(false);
    s.remove.mockResolvedValue(null);
    const svc = new SurprisesService(s, journal);
    await expect(svc.update('boss', 'x', input)).rejects.toMatchObject({ status: 404 });
    await expect(svc.remove('boss', 'x')).rejects.toMatchObject({ status: 404 });
  });
});
