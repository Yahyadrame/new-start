import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { recordActivity } from '../../../shared/progress/daily-activity.js';
import { localDay, streakUpdate } from '../../../shared/progress/streak.js';
import type { SeriesStore } from '../application/series.js';

@Injectable()
export class PrismaSeriesStore implements SeriesStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async progress(userId: string, now: Date = new Date()) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    });
    const rows = await this.db.episodeProgress.findMany({
      where: { userId },
      select: { episodeId: true, completedDay: true },
    });
    return {
      today: localDay(now, user?.timezone ?? 'UTC'),
      doneDays: new Map(rows.map((r) => [r.episodeId, r.completedDay.toISOString().slice(0, 10)])),
    };
  }

  async complete(userId: string, episodeId: string, day: string, xp: number) {
    const completedDay = new Date(`${day}T00:00:00Z`);
    await this.db.$transaction(async (tx) => {
      // Deux envois en même temps : la clé unique n'en laisse passer qu'un, l'XP n'est donné qu'une fois.
      const { count } = await tx.episodeProgress.createMany({
        data: [{ userId, episodeId, completedDay }],
        skipDuplicates: true,
      });
      if (!count) return;
      const streak = await streakUpdate(tx, userId);
      await tx.user.update({ where: { id: userId }, data: { xp: { increment: xp }, ...streak } });
      await recordActivity(tx, userId, completedDay, { xpEarned: xp });
    });
  }
}
