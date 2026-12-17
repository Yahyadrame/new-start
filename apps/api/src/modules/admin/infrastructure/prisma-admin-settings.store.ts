import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminSettingsStore } from '../application/admin-settings.js';

@Injectable()
export class PrismaAdminSettingsStore implements AdminSettingsStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  admins() {
    return this.db.user.findMany({
      where: { role: 'ADMIN' },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        firstName: true,
        identities: { select: { provider: true, subject: true } },
        adminTotp: { select: { confirmedAt: true } },
      },
    });
  }
}
