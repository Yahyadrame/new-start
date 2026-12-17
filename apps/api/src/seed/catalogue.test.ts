import { AGENT_STATUSES } from '@newstart/shared';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { parseCatalogue, seedCatalogue, type CatalogueDb } from './catalogue.js';

const AGENTS_STATUS_SLUGS = Object.keys(AGENT_STATUSES);
const FILE = readFileSync(new URL('../../../../data/catalogue.json', import.meta.url), 'utf8');
const { topics: TOPICS, agents: AGENTS } = parseCatalogue(FILE);

function fakeDb() {
  const topics: string[] = [];
  const agents: { slug: string; topicId: string | null }[] = [];
  const db: CatalogueDb = {
    topic: {
      upsert: vi.fn((args) => {
        topics.push(args.where.slug);
        return Promise.resolve({ id: `id-${args.where.slug}` });
      }),
    },
    agent: {
      upsert: vi.fn((args) => {
        agents.push({ slug: args.where.slug, topicId: args.create.topicId });
        return Promise.resolve({});
      }),
    },
  };
  return { db, topics, agents };
}

describe('data/catalogue.json', () => {
  it('réserve le slug new-start au compte officiel', () => {
    expect(AGENTS.map((a) => a.slug)).not.toContain('new-start');
  });

  it('compte 22 thèmes et 133 contacts, les 12 de docs/03 en tête', () => {
    expect(TOPICS).toHaveLength(22);
    expect(AGENTS).toHaveLength(133);
    expect(AGENTS.slice(0, 12).map((a) => a.slug)).toEqual([
      'jade',
      'sam',
      'leo',
      'carter',
      'emma',
      'daniel',
      'grant',
      'maya',
      'kofi',
      'marcus',
      'nina',
      'prof-ade',
    ]);
  });
  it('donne un contact à chaque thème, et un statut à chaque contact', () => {
    for (const t of TOPICS) expect(AGENTS.some((a) => a.topic === t.slug)).toBe(true);
    for (const a of AGENTS) expect(AGENTS_STATUS_SLUGS).toContain(a.slug);
  });
  it("n'a ni slug ni nom en double", () => {
    expect(new Set(AGENTS.map((a) => a.slug)).size).toBe(AGENTS.length);
    expect(new Set(AGENTS.map((a) => a.name)).size).toBe(AGENTS.length);
  });
  it('donne 5 contacts à chaque thème complété', () => {
    for (const slug of [
      'love',
      'studies',
      'work',
      'travel',
      'news',
      'health',
      'fashion',
      'art',
      'nature',
      'books',
      'science',
      'faith',
      'pets',
      'money',
      'cars',
      'family',
    ])
      expect(AGENTS.filter((a) => a.topic === slug)).toHaveLength(5);
  });
  it('donne 8 contacts aux thèmes populaires', () => {
    for (const slug of ['sport', 'tech', 'culture', 'gaming', 'cooking'])
      expect(AGENTS.filter((a) => a.topic === slug)).toHaveLength(8);
  });
  it('interdit le conseil de placement aux contacts Argent', () => {
    for (const a of AGENTS.filter((x) => x.topic === 'money'))
      expect(a.persona).toMatch(/never gives investment advice/);
  });
  it('propose 10 professeurs dans les cours d’anglais', () => {
    expect(AGENTS.filter((a) => a.topic === 'english')).toHaveLength(10);
  });
  it('réserve aux majeurs le thème Amour et lui seul', () => {
    expect(TOPICS.filter((t) => t.adultOnly).map((t) => t.slug)).toEqual(['love']);
    expect(AGENTS.filter((a) => a.topic === 'love').map((a) => a.slug)).toEqual([
      'maya',
      'kofi',
      'rosa',
      'eli',
      'june',
    ]);
  });
  it("ne fait jamais d'un contact Amour le partenaire de l'utilisateur", () => {
    for (const a of AGENTS.filter((x) => x.topic === 'love'))
      expect(a.persona).toMatch(/never a romantic partner/);
  });
});

describe('parseCatalogue', () => {
  const valid = JSON.parse(FILE) as { topics: unknown[]; agents: Record<string, unknown>[] };
  it('refuse une fiche incomplète', () => {
    const bad = { ...valid, agents: [{ ...valid.agents[0], persona: '' }] };
    expect(() => parseCatalogue(JSON.stringify(bad))).toThrow();
  });
  it('refuse une fiche sans présentation, sans intérêts ou au niveau inconnu', () => {
    for (const patch of [{ bioFr: '' }, { interests: ['a', 'b'] }, { level: 'Z9' }]) {
      const bad = { ...valid, agents: [{ ...valid.agents[0], ...patch }] };
      expect(() => parseCatalogue(JSON.stringify(bad))).toThrow();
    }
  });
  it('refuse moins de 3 suggestions', () => {
    const bad = { ...valid, agents: [{ ...valid.agents[0], suggestions: ['a'] }] };
    expect(() => parseCatalogue(JSON.stringify(bad))).toThrow();
  });
  it('refuse un contact qui renvoie à un thème absent', () => {
    const bad = { ...valid, agents: [{ ...valid.agents[0], topic: 'inconnu' }] };
    expect(() => parseCatalogue(JSON.stringify(bad))).toThrow(/thème absent/);
  });
});

describe('seedCatalogue', () => {
  it('crée les thèmes avant les contacts et relie chaque contact à son thème', async () => {
    const { db, topics, agents } = fakeDb();
    const n = await seedCatalogue(db, FILE);
    expect(n).toEqual({ topics: 22, agents: 133 });
    expect(topics).toHaveLength(22);
    expect(agents.find((a) => a.slug === 'maya')?.topicId).toBe('id-love');
    expect(agents.find((a) => a.slug === 'jade')?.topicId).toBeNull();
  });
  it('est rejouable : une clé `slug` et une mise à jour pour chaque fiche', async () => {
    const { db } = fakeDb();
    await seedCatalogue(db, FILE);
    const calls = vi.mocked(db.agent.upsert).mock.calls;
    expect(calls).toHaveLength(133);
    for (const [args] of calls) expect(args.update).toEqual(args.create);
  });
  it('ne réécrit jamais l’activation : la console la règle (NS-711)', async () => {
    const { db } = fakeDb();
    await seedCatalogue(db, FILE);
    for (const [args] of vi.mocked(db.agent.upsert).mock.calls) {
      expect(args.update).not.toHaveProperty('isActive');
      expect(args.create).not.toHaveProperty('isActive');
    }
  });
});
