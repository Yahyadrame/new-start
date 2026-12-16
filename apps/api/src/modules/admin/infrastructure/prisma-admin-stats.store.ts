import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminStatsStore } from '../application/admin-stats.js';

/** Lit les comptes et les compteurs d'activité, jamais les messages. */
@Injectable()
export class PrismaAdminStatsStore implements AdminStatsStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  totalUsers() {
    return this.db.user.count();
  }

  async activeSince(from: Date) {
    // ponytail: une ligne par personne active ; passer à count(distinct) en SQL au-delà de 10 000.
    const rows = await this.db.dailyActivity.groupBy({
      by: ['userId'],
      where: { day: { gte: from } },
    });
    return rows.length;
  }

  async signups(from: Date) {
    // ponytail: les dates sont regroupées en mémoire ; regrouper en SQL si les inscrits explosent.
    const rows = await this.db.user.findMany({
      where: { createdAt: { gte: from } },
      select: { createdAt: true },
    });
    return rows.map((r) => r.createdAt);
  }

  async activity(from: Date) {
    const rows = await this.db.dailyActivity.groupBy({
      by: ['day'],
      where: { day: { gte: from } },
      _count: { _all: true },
      _sum: { messagesSent: true },
    });
    return rows.map((r) => ({
      day: r.day,
      active: r._count._all,
      messages: r._sum.messagesSent ?? 0,
    }));
  }

  async episodes(from: Date) {
    const rows = await this.db.episodeProgress.groupBy({
      by: ['completedDay'],
      where: { completedDay: { gte: from } },
      _count: { _all: true },
    });
    return rows.map((r) => ({ day: r.completedDay, count: r._count._all }));
  }
}
