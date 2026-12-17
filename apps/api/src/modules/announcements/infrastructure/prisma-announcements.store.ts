import { Inject, Injectable } from '@nestjs/common';
import {
  ANNOUNCEMENT_CHANNELS,
  type AdminAnnouncementItem,
  type AnnouncementChannel,
  type AnnouncementInput,
  type AnnouncementItem,
} from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AnnouncementsStore } from '../application/announcements.js';

type Row = {
  id: string;
  title: string;
  body: string;
  startsAt: Date;
  endsAt: Date | null;
  channels: string[];
  buttonLabel: string | null;
  buttonPath: string | null;
};

const isChannel = (value: string): value is AnnouncementChannel =>
  (ANNOUNCEMENT_CHANNELS as readonly string[]).includes(value);

const toItem = (r: Row): AnnouncementItem => ({
  id: r.id,
  title: r.title,
  body: r.body,
  startsAt: r.startsAt.toISOString(),
  endsAt: r.endsAt?.toISOString() ?? null,
  channels: r.channels.filter(isChannel),
  button: r.buttonLabel && r.buttonPath ? { label: r.buttonLabel, path: r.buttonPath } : null,
});

const select = {
  id: true,
  title: true,
  body: true,
  startsAt: true,
  endsAt: true,
  channels: true,
  buttonLabel: true,
  buttonPath: true,
} as const;
const newest = { startsAt: 'desc' } as const;
const toData = ({ title, body, startsAt, endsAt, channels, button }: AnnouncementInput) => ({
  title,
  body,
  ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
  endsAt: endsAt ? new Date(endsAt) : null,
  ...(channels ? { channels } : {}),
  buttonLabel: button?.label ?? null,
  buttonPath: button?.path ?? null,
});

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

  async all(): Promise<AdminAnnouncementItem[]> {
    const rows = await this.db.announcement.findMany({
      orderBy: newest,
      select: { ...select, _count: { select: { views: true } } },
    });
    return rows.map(({ _count, ...row }) => ({ ...toItem(row), views: _count.views }));
  }

  async banner(now: Date) {
    const row = await this.db.announcement.findFirst({
      where: {
        channels: { has: 'banner' },
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gt: now } }],
      },
      orderBy: newest,
      select,
    });
    return row ? toItem(row) : null;
  }

  async addView(announcementId: string, userId: string) {
    const exists = await this.db.announcement.count({ where: { id: announcementId } });
    if (!exists) return false;
    await this.db.announcementView.upsert({
      where: { announcementId_userId: { announcementId, userId } },
      create: { announcementId, userId },
      update: {},
    });
    return true;
  }

  async create(input: AnnouncementInput) {
    return toItem(await this.db.announcement.create({ data: toData(input), select }));
  }

  async update(id: string, input: AnnouncementInput) {
    const { count } = await this.db.announcement.updateMany({
      where: { id },
      data: toData(input),
    });
    return count > 0;
  }

  async remove(id: string) {
    const row = await this.db.announcement.findUnique({ where: { id }, select: { title: true } });
    if (!row) return null;
    const { count } = await this.db.announcement.deleteMany({ where: { id } });
    return count > 0 ? row.title : null;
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
