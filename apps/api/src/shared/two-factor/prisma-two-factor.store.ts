import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TwoFactorRow, TwoFactorStore } from './two-factor.js';

const select = {
  secret: true,
  confirmedAt: true,
  failures: true,
  lockedUntil: true,
  lastStep: true,
  verifiedUntil: true,
} as const;

@Injectable()
export class PrismaTwoFactorStore implements TwoFactorStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  get(userId: string): Promise<TwoFactorRow | null> {
    return this.db.adminTotp.findUnique({ where: { userId }, select });
  }

  async put(userId: string, row: TwoFactorRow): Promise<void> {
    await this.db.adminTotp.upsert({
      where: { userId },
      create: { userId, ...row },
      update: row,
    });
  }

  async remove(userId: string): Promise<void> {
    await this.db.adminTotp.deleteMany({ where: { userId } });
  }
}
