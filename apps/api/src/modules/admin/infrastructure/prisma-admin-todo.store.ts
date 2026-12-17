import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminTodoStore } from '../application/admin-todo.js';

@Injectable()
export class PrismaAdminTodoStore implements AdminTodoStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  draftStatuses() {
    return this.db.statusItem.count({ where: { state: 'DRAFT' } });
  }

  plannedAnnouncements(now: Date) {
    return this.db.announcement.count({ where: { startsAt: { gt: now } } });
  }
}
