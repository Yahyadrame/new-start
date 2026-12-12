import { Inject, Injectable } from '@nestjs/common';
import type { AnnouncementInput, AnnouncementItem } from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AnnouncementsStore } from '../application/announcements.js';

type Row = { id: string; title: string; body: string; startsAt: Date; endsAt: Date | null };

const toItem = (r: Row): AnnouncementItem => ({
  id: r.id,
  title: r.title,
  body: r.body,
  startsAt: r.startsAt.toISOString(),
  endsAt: r.endsAt?.toISOString() ?? null,
});

const select = { id: true, title: true, body: true, startsAt: true, endsAt: true } as const;
const newest = { startsAt: 'desc' } as const;

@Injectable()
export class PrismaAnnouncementsStore implements AnnouncementsStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async active(now: Date) {
    const rows = await this.db.announcement.findMany({
      where: { startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      orderBy: newest,
      select,
    });
    return rows.map(toItem);
  }

  async all() {
    return (await this.db.announcement.findMany({ orderBy: newest, select })).map(toItem);
  }

  async create({ title, body, endsAt }: AnnouncementInput) {
    const row = await this.db.announcement.create({
      data: { title, body, endsAt: endsAt ? new Date(endsAt) : null },
      select,
    });
    return toItem(row);
  }

  async remove(id: string) {
    const { count } = await this.db.announcement.deleteMany({ where: { id } });
    return count > 0;
  }

  async readSince(userId: string) {
    const user = await this.db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { announcementsReadAt: true, createdAt: true },
    });
    return user.announcementsReadAt ?? user.createdAt;
  }

  async markRead(userId: string, at: Date) {
    await this.db.user.update({ where: { id: userId }, data: { announcementsReadAt: at } });
  }
}
