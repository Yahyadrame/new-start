import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AdminStatusesStore } from './admin-statuses.js';
import { StatusGenerator } from './status-generator.js';

const req = { kind: 'WORD', topicSlug: 'tech', level: 'B1', count: 3 } as const;
const item = (n: number) => ({ headline: `Mot ${n}`, bodyEn: `Word ${n}.`, bodyFr: `Mot ${n}.` });

const make = (...texts: (string | Error | { fake: true })[]) => {
  const complete = vi.fn();
  for (const t of texts) {
    if (t instanceof Error) complete.mockRejectedValueOnce(t);
    else if (typeof t === 'string') complete.mockResolvedValueOnce({ text: t });
    else complete.mockResolvedValueOnce({ text: '{}', fake: true });
  }
  const store = {
    addDrafts: vi.fn().mockImplementation(async (rows: unknown[]) => rows.length),
    log: vi.fn().mockResolvedValue(undefined),
  };
  const gen = new StatusGenerator({ name: 'x', complete }, store as unknown as AdminStatusesStore);
  return { gen, complete, store };
};
const written = JSON.stringify({ items: [item(1), item(2), item(3), { headline: '' }, 'bof'] });

describe('StatusGenerator', () => {
  it('écrit, fait contrôler, puis enregistre seulement les textes retenus en brouillon', async () => {
    const { gen, complete, store } = make(written, '{"ok":[0,2]}');
    expect(await gen.generate('boss', req)).toEqual({ asked: 3, kept: 2, added: 2 });
    expect(complete).toHaveBeenCalledTimes(2);
    const saved = store.addDrafts.mock.calls[0]?.[0] as Record<string, unknown>[];
    expect(saved.map((r) => r.bodyEn)).toEqual(['Word 1.', 'Word 3.']);
    expect(saved[0]).toMatchObject({
      kind: 'WORD',
      topicSlug: 'tech',
      agentSlug: null,
      level: 'B1',
    });
    expect(saved[0]?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(store.log).toHaveBeenCalledWith(
      'boss',
      'generate',
      expect.stringContaining('2 brouillons'),
    );
  });

  it('n’enregistre rien (et ne relit pas) quand aucun texte n’est valide', async () => {
    const { gen, complete, store } = make('{"items":[{"headline":""}]}');
    expect(await gen.generate('boss', { ...req, topicSlug: null })).toEqual({
      asked: 3,
      kept: 0,
      added: 0,
    });
    expect(complete).toHaveBeenCalledTimes(1);
    expect(store.addDrafts).not.toHaveBeenCalled();
    expect(store.log).toHaveBeenCalledWith('boss', 'generate', expect.stringContaining('général'));
  });

  it('n’enregistre rien quand le contrôle refuse tout', async () => {
    const { gen, store } = make(written, '{"ok":[]}');
    expect((await gen.generate('boss', req)).added).toBe(0);
    expect(store.addDrafts).not.toHaveBeenCalled();
  });

  it('503 avec l’adaptateur factice, 502 si le fournisseur échoue ou répond mal', async () => {
    await expect(make({ fake: true }).gen.generate('b', req)).rejects.toMatchObject({
      status: 503,
    });
    await expect(make(new Error('réseau')).gen.generate('b', req)).rejects.toMatchObject({
      status: 502,
    });
    await expect(make('pas du json').gen.generate('b', req)).rejects.toMatchObject({ status: 502 });
    const bad = make(written, '{"ok":"non"}');
    await expect(bad.gen.generate('b', req)).rejects.toBeInstanceOf(HttpException);
    expect(bad.store.addDrafts).not.toHaveBeenCalled();
  });
});
