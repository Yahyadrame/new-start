import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminPlansStore } from '../application/admin-plans.js';

@Injectable()
export class PrismaAdminPlansStore implements AdminPlansStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  all() {
    return this.db.plan.findMany({
      orderBy: { position: 'asc' },
      select: {
        code: true,
        nameFr: true,
        periodDays: true,
        renews: true,
        prices: {
          orderBy: { currency: 'asc' },
          select: { currency: true, amountMinor: true },
        },
      },
    });
  }
}
