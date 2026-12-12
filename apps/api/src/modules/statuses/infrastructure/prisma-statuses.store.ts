import { Inject, Injectable } from '@nestjs/common';
import type { Cefr } from '../../../generated/prisma/client.js';
import type { StatusListItem } from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { StatusAgent, StatusesStore, StatusTier } from '../application/statuses.js';

// Même règle que le catalogue : sans le droit, on écarte les contacts d'un thème réservé aux majeurs.
const agentWhere = (adult: boolean) => ({
  isActive: true,
  ...(adult ? {} : { NOT: { topic: { adultOnly: true } } }),
});

/** Les seuls contacts que la personne a ajoutés, c'est-à-dire avec qui elle a une conversation. */
const myAgentWhere = (userId: string, adult: boolean) => ({
  ...agentWhere(adult),
  conversations: { some: { userId } },
});

/** Les entrées validées de ce tiroir, au niveau demandé, que ce contact n'a pas encore publiées. */
const freshWhere = (agent: StatusAgent, level: string, tier: StatusTier) => ({
  state: 'APPROVED' as const,
  OR: [{ level: null }, { level: level as Cefr }],
  posts: { none: { agentId: agent.id, level: level as Cefr } },
  ...(tier === 'agent'
    ? { agentSlug: agent.slug }
    : tier === 'topic'
      ? { agentSlug: null, topicSlug: agent.topicSlug }
      : { agentSlug: null, topicSlug: null }),
});

@Injectable()
export class PrismaStatusesStore implements StatusesStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  profile(userId: string) {
    return this.db.user.findUnique({
      where: { id: userId },
      select: { level: true, birthYear: true },
    });
  }

  async agents(userId: string, adult: boolean): Promise<StatusAgent[]> {
    const rows = await this.db.agent.findMany({
      where: myAgentWhere(userId, adult),
      select: { id: true, slug: true, topic: { select: { slug: true } } },
      orderBy: { name: 'asc' },
    });
    return rows.map((a) => ({ id: a.id, slug: a.slug, topicSlug: a.topic?.slug ?? null }));
  }

  async postedAgentIds(day: Date, level: string): Promise<Set<string>> {
    const rows = await this.db.statusPost.findMany({
      where: { day, level: level as Cefr },
      select: { agentId: true },
    });
    return new Set(rows.map((r) => r.agentId));
  }

  countFresh(agent: StatusAgent, level: string, tier: StatusTier) {
    return this.db.statusItem.count({ where: freshWhere(agent, level, tier) });
  }

  async freshAt(agent: StatusAgent, level: string, tier: StatusTier, offset: number) {
    const [row] = await this.db.statusItem.findMany({
      where: freshWhere(agent, level, tier),
      orderBy: { id: 'asc' },
      skip: offset,
      take: 1,
      select: { id: true },
    });
    return row?.id ?? null;
  }

  async oldestPublished(agentId: string, level: string) {
    const row = await this.db.statusPost.findFirst({
      where: { agentId, level: level as Cefr },
      orderBy: { day: 'asc' },
      select: { itemId: true },
    });
    return row?.itemId ?? null;
  }

  async createPost(agentId: string, day: Date, level: string, itemId: string) {
    await this.db.statusPost.createMany({
      data: [{ agentId, day, level: level as Cefr, itemId }],
      skipDuplicates: true,
    });
  }

  async list(userId: string, day: Date, level: string, adult: boolean): Promise<StatusListItem[]> {
    const rows = await this.db.statusPost.findMany({
      where: { day, level: level as Cefr, agent: myAgentWhere(userId, adult) },
      orderBy: { agent: { name: 'asc' } },
      select: {
        id: true,
        day: true,
        agent: { select: { slug: true, name: true, initials: true, accent: true } },
        item: { select: { kind: true, headline: true, bodyEn: true, bodyFr: true } },
        views: { where: { userId }, select: { id: true } },
      },
    });
    return rows.map((r) => ({
      postId: r.id,
      agent: r.agent,
      ...r.item,
      day: r.day.toISOString().slice(0, 10),
      viewed: r.views.length > 0,
    }));
  }

  async markViewed(userId: string, postId: string) {
    const post = await this.db.statusPost.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) return false;
    await this.db.statusView.upsert({
      where: { userId_postId: { userId, postId } },
      create: { userId, postId },
      update: {},
    });
    return true;
  }
}
