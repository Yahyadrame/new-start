import { Inject, Injectable } from '@nestjs/common';
import type { AdminLogItem, AdminStatusItem, StatusCounts, StatusState } from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { saveStatusItems, type StatusItemRow } from '../../../seed/statuses.js';
import type { AdminStatusesStore } from '../application/admin-statuses.js';

const select = {
  id: true,
  kind: true,
  topicSlug: true,
  agentSlug: true,
  level: true,
  headline: true,
  bodyEn: true,
  bodyFr: true,
  source: true,
  state: true,
  posts: { select: { _count: { select: { views: true } } } },
} as const;

@Injectable()
export class PrismaAdminStatusesStore implements AdminStatusesStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async counts(): Promise<StatusCounts> {
    const rows = await this.db.statusItem.groupBy({ by: ['state'], _count: { _all: true } });
    const counts: StatusCounts = { DRAFT: 0, APPROVED: 0, ARCHIVED: 0 };
    for (const r of rows) counts[r.state] = r._count._all;
    return counts;
  }

  async list({ state, q, skip, take }: Parameters<AdminStatusesStore['list']>[0]): Promise<{
    items: AdminStatusItem[];
    total: number;
  }> {
    const contains = (field: 'headline' | 'bodyEn' | 'bodyFr') => ({
      [field]: { contains: q, mode: 'insensitive' as const },
    });
    const where = {
      ...(state ? { state } : {}),
      ...(q ? { OR: [contains('headline'), contains('bodyEn'), contains('bodyFr')] } : {}),
    };
    const [items, total] = await Promise.all([
      this.db.statusItem.findMany({ where, select, orderBy: { id: 'desc' }, skip, take }),
      this.db.statusItem.count({ where }),
    ]);
    const slugs = items.flatMap((i) => (i.agentSlug ? [i.agentSlug] : []));
    const agents = slugs.length
      ? await this.db.agent.findMany({
          where: { slug: { in: slugs } },
          select: { slug: true, name: true },
        })
      : [];
    const names = new Map(agents.map((a) => [a.slug, a.name]));
    return {
      items: items.map(({ posts, ...item }) => ({
        ...item,
        agentName: (item.agentSlug && names.get(item.agentSlug)) || null,
        views: posts.reduce((sum, p) => sum + p._count.views, 0),
      })),
      total,
    };
  }

  add(items: StatusItemRow[]): Promise<number> {
    return saveStatusItems(this.db, items, 'admin');
  }

  addDrafts(items: StatusItemRow[]): Promise<number> {
    return saveStatusItems(this.db, items, 'ai', 'DRAFT');
  }

  async setState(id: string, state: StatusState): Promise<boolean> {
    const { count } = await this.db.statusItem.updateMany({ where: { id }, data: { state } });
    return count > 0;
  }

  async setStates(ids: string[], state: StatusState): Promise<number> {
    const { count } = await this.db.statusItem.updateMany({
      where: { id: { in: ids } },
      data: { state },
    });
    return count;
  }

  async log(userId: string, action: AdminLogItem['action'], detail: string): Promise<void> {
    await this.db.adminLog.create({ data: { userId, action, detail } });
  }

  async recentLogs(limit: number): Promise<AdminLogItem[]> {
    const rows = await this.db.adminLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        action: true,
        detail: true,
        createdAt: true,
        user: { select: { firstName: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      admin: r.user?.firstName ?? null,
      action: r.action as AdminLogItem['action'],
      detail: r.detail,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
