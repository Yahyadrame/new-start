import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminAgentsStore } from './prisma-admin-agents.store.js';

const agent = {
  id: 'i1',
  slug: 'jade',
  name: 'Jade',
  initials: 'JA',
  category: 'Quotidien',
  level: 'B1',
  isActive: true,
  isPremium: false,
};

const make = () => {
  const db = {
    agent: {
      findMany: vi
        .fn()
        .mockResolvedValue([agent, { ...agent, id: 'i2', slug: 'sam', name: 'Sam' }]),
      findUnique: vi.fn().mockResolvedValue({ name: 'Jade' }),
      update: vi.fn().mockResolvedValue({}),
    },
    topic: {
      findMany: vi
        .fn()
        .mockResolvedValue([
          { slug: 'love', nameFr: 'Amour', adultOnly: true, _count: { agents: 8 } },
        ]),
    },
    conversation: {
      groupBy: vi.fn().mockResolvedValue([
        { agentId: 'i1', _count: { _all: 30 } },
        { agentId: 'i9', _count: { _all: 10 } },
      ]),
    },
  };
  return { db, store: new PrismaAdminAgentsStore(db as unknown as PrismaService) };
};

describe('PrismaAdminAgentsStore', () => {
  it('compte les conversations par contact, 0 sans conversation, sans lire un message', async () => {
    const { db, store } = make();
    const overview = await store.overview();
    expect(overview.agents.map((a) => [a.slug, a.conversations])).toEqual([
      ['jade', 30],
      ['sam', 0],
    ]);
    expect(overview.agents[0]).not.toHaveProperty('id');
    expect(overview.totalConversations).toBe(40);
    expect(overview.topics).toEqual([
      { slug: 'love', nameFr: 'Amour', adultOnly: true, agents: 8 },
    ]);
    expect(db.conversation.groupBy).toHaveBeenCalledWith({
      by: ['agentId'],
      _count: { _all: true },
    });
  });

  it('active un contact et rend son nom, ou null s’il n’existe pas', async () => {
    const { db, store } = make();
    expect(await store.setActive('jade', false)).toBe('Jade');
    expect(db.agent.update).toHaveBeenCalledWith({
      where: { slug: 'jade' },
      data: { isActive: false },
    });
    db.agent.findUnique.mockResolvedValueOnce(null);
    expect(await store.setActive('x', true)).toBeNull();
    expect(db.agent.update).toHaveBeenCalledTimes(1);
  });
});
