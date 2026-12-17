import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AnnouncementsOutbox, DueAnnouncement } from '../application/send-announcements.js';

/** Le type des notifications d'annonce : la « journée » de la clé unique est l'identifiant de l'annonce. */
export const ANNOUNCEMENT_KIND = 'announcement';

@Injectable()
export class PrismaAnnouncementsOutbox implements AnnouncementsOutbox {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async claimDue(now: Date): Promise<DueAnnouncement[]> {
    const rows = await this.db.announcement.findMany({
      where: {
        channels: { has: 'notification' },
        notifiedAt: null,
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gt: now } }],
      },
      select: { id: true, title: true, body: true, buttonPath: true },
    });
    const claimed: DueAnnouncement[] = [];
    for (const { buttonPath, ...row } of rows) {
      // Deux instances en même temps : une seule voit count = 1.
      const { count } = await this.db.announcement.updateMany({
        where: { id: row.id, notifiedAt: null },
        data: { notifiedAt: now },
      });
      if (count === 1) claimed.push({ ...row, path: buttonPath });
    }
    return claimed;
  }

  async userBatch(after: string | null, take: number) {
    const rows = await this.db.user.findMany({
      where: { suspendedAt: null, ...(after ? { id: { gt: after } } : {}) },
      orderBy: { id: 'asc' },
      take,
      select: { id: true },
    });
    return rows.map((r) => r.id);
  }

  async record(announcement: DueAnnouncement, userIds: string[]) {
    const { count } = await this.db.notificationLog.createMany({
      data: userIds.map((userId) => ({
        userId,
        kind: ANNOUNCEMENT_KIND,
        day: announcement.id,
        title: announcement.title,
        body: announcement.body,
      })),
      skipDuplicates: true,
    });
    return count;
  }
}
