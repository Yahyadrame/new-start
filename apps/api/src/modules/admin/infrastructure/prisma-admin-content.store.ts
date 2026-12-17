import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminContentStore } from '../application/admin-content.js';

@Injectable()
export class PrismaAdminContentStore implements AdminContentStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async words(q: string, after: number | null, take: number) {
    const where = q ? { text: { contains: q, mode: 'insensitive' as const } } : {};
    const [rows, total] = await Promise.all([
      this.db.word.findMany({
        where: { ...where, ...(after === null ? {} : { id: { gt: after } }) },
        orderBy: { id: 'asc' },
        take,
        select: { id: true, text: true, translation: true, week: true, stress: true },
      }),
      this.db.word.count({ where }),
    ]);
    return { rows, total };
  }

  async expressions(q: string, after: number | null, take: number) {
    const where = q ? { text: { contains: q, mode: 'insensitive' as const } } : {};
    const [rows, total] = await Promise.all([
      this.db.expression.findMany({
        where: { ...where, ...(after === null ? {} : { id: { gt: after } }) },
        orderBy: { id: 'asc' },
        take,
        select: {
          id: true,
          text: true,
          meaningFr: true,
          situation: true,
          register: true,
          week: true,
        },
      }),
      this.db.expression.count({ where }),
    ]);
    return { rows, total };
  }

  async completions() {
    const rows = await this.db.episodeProgress.groupBy({
      by: ['episodeId'],
      _count: { _all: true },
    });
    return Object.fromEntries(rows.map((r) => [r.episodeId, r._count._all]));
  }

  users() {
    return this.db.user.count();
  }
}
