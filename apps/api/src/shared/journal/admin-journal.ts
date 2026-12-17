import { Inject, Injectable } from '@nestjs/common';
import type { AdminAction, AdminLogPage, AdminLogQuery } from '@newstart/shared';
import { PrismaService } from '../prisma/prisma.service.js';

const PAGE = 30;

/** Le journal commun des actions de l'équipe. Jamais de donnée personnelle dans `detail`. */
@Injectable()
export class AdminJournal {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async record(userId: string, action: AdminAction, detail: string, target?: string) {
    await this.db.adminLog.create({
      data: { userId, action, detail, target: target ?? null },
    });
  }

  async page({ action, cursor }: AdminLogQuery): Promise<AdminLogPage> {
    const rows = await this.db.adminLog.findMany({
      where: action ? { action } : {},
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        action: true,
        detail: true,
        target: true,
        createdAt: true,
        user: { select: { firstName: true } },
      },
    });
    const items = rows.slice(0, PAGE).map(({ user, createdAt, action, ...row }) => ({
      ...row,
      action: action as AdminAction,
      admin: user?.firstName ?? null,
      createdAt: createdAt.toISOString(),
    }));
    return { items, nextCursor: rows.length > PAGE ? (items[PAGE - 1]?.id ?? null) : null };
  }
}
