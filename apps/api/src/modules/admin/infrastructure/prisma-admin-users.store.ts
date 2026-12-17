import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminUsersStore } from '../application/admin-users.js';

/** Seulement ces champs : jamais de message, de correction, de carnet ni de média. */
const select = {
  id: true,
  level: true,
  lastActiveDay: true,
  createdAt: true,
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

  count() {
    return this.db.user.count();
  }
}
