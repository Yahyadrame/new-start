import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminUsersStore } from '../application/admin-users.js';

/** Seulement ces champs : jamais de message, de correction, de carnet ni de média. */
const select = {
  id: true,
  level: true,
  lastActiveDay: true,
  createdAt: true,
  suspendedAt: true,
  identities: { select: { provider: true, subject: true } },
} as const;

@Injectable()
export class PrismaAdminUsersStore implements AdminUsersStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  list(limit: number, cursor: string | undefined) {
    return this.db.user.findMany({
      orderBy: { id: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select,
    });
  }

  find(subject: string) {
    return this.db.user.findMany({
      where: { identities: { some: { subject } } },
      take: 5,
      select,
    });
  }

  profile(id: string, since: Date) {
    return this.db.user.findUnique({
      where: { id },
      select: {
        ...select,
        goal: true,
        locale: true,
        countryCode: true,
        birthYear: true,
        xp: true,
        streakDays: true,
        voiceConsentAt: true,
        photoConsentAt: true,
        smsOptIn: true,
        pausedUntil: true,
        activities: {
          where: { day: { gte: since } },
          orderBy: { day: 'asc' },
          select: { day: true, messagesSent: true, gamesPlayed: true, spokenSeconds: true },
        },
      },
    });
  }

  async setSuspended(id: string, at: Date | null) {
    return this.db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id }, select: { role: true } });
      if (!user) return 'missing';
      if (user.role === 'ADMIN') return 'admin';
      await tx.user.update({ where: { id }, data: { suspendedAt: at } });
      if (at) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: at },
        });
      }
      return 'done';
    });
  }

  countSuspended() {
    return this.db.user.count({ where: { suspendedAt: { not: null } } });
  }

  count() {
    return this.db.user.count();
  }
}
