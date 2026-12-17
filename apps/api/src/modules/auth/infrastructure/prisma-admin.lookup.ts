import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { TwoFactor } from '../../../shared/two-factor/two-factor.js';
import type { AdminLookup } from '../../../shared/auth/admin.guard.js';

@Injectable()
export class PrismaAdminLookup implements AdminLookup {
  constructor(
    @Inject(PrismaService) private readonly db: PrismaService,
    @Inject(TwoFactor) private readonly twoFactor: TwoFactor,
  ) {}

  async twoFactorEnrolled(userId: string): Promise<boolean> {
    return (await this.twoFactor.status(userId)).enabled;
  }

  twoFactorCleared(userId: string): Promise<boolean> {
    return this.twoFactor.isCleared(userId);
  }

  async isAdmin(userId: string): Promise<boolean> {
    const user = await this.db.user.findUnique({ where: { id: userId }, select: { role: true } });
    return user?.role === 'ADMIN';
  }
}
