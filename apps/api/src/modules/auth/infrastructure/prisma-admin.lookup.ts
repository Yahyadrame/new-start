import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminLookup } from '../../../shared/auth/admin.guard.js';

@Injectable()
export class PrismaAdminLookup implements AdminLookup {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async isAdmin(userId: string): Promise<boolean> {
    const user = await this.db.user.findUnique({ where: { id: userId }, select: { role: true } });
    return user?.role === 'ADMIN';
  }
}
