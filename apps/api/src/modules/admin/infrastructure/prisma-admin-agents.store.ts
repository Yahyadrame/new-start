import { Inject, Injectable } from '@nestjs/common';
import type { AdminAgentsOverview } from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminAgentsStore } from '../application/admin-agents.js';

@Injectable()
export class PrismaAdminAgentsStore implements AdminAgentsStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async overview(): Promise<AdminAgentsOverview> {
    const [agents, topics, counts] = await Promise.all([
      this.db.agent.findMany({
        orderBy: { name: 'asc' },
        select: {
          id: true,
          slug: true,
          name: true,
          initials: true,
          category: true,
          level: true,
          isActive: true,
          isPremium: true,
        },
      }),
      this.db.topic.findMany({
        orderBy: { order: 'asc' },
        select: { slug: true, nameFr: true, adultOnly: true, _count: { select: { agents: true } } },
      }),
      this.db.conversation.groupBy({ by: ['agentId'], _count: { _all: true } }),
    ]);
    const perAgent = new Map(counts.map((row) => [row.agentId, row._count._all]));
    return {
      agents: agents.map(({ id, ...agent }) => ({
        ...agent,
        conversations: perAgent.get(id) ?? 0,
      })),
      topics: topics.map(({ _count, ...topic }) => ({ ...topic, agents: _count.agents })),
      totalConversations: counts.reduce((sum, row) => sum + row._count._all, 0),
    };
  }

  async setActive(slug: string, isActive: boolean) {
    const agent = await this.db.agent.findUnique({ where: { slug }, select: { name: true } });
    if (!agent) return null;
    await this.db.agent.update({ where: { slug }, data: { isActive } });
    return agent.name;
  }
}
