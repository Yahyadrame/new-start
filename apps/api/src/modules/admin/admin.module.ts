import { Module } from '@nestjs/common';
import type { AiProviders } from '@newstart/ai';
import {
  ADMIN_STATUSES_STORE,
  AdminStatusesService,
  type AdminStatusesStore,
} from './application/admin-statuses.js';
import {
  ADMIN_STATS_STORE,
  AdminStatsService,
  type AdminStatsStore,
} from './application/admin-stats.js';
import { PrismaAdminStatsStore } from './infrastructure/prisma-admin-stats.store.js';
import { AdminJournal } from '../../shared/journal/admin-journal.js';
import { AdminSecurityController } from './interface/admin-security.controller.js';
import { AdminLogController } from './interface/admin-log.controller.js';
import { AdminStatsController } from './interface/admin-stats.controller.js';
import { AI } from '../../shared/ai/ai.module.js';
import { StatusGenerator } from './application/status-generator.js';
import { PrismaAdminStatusesStore } from './infrastructure/prisma-admin-statuses.store.js';
import { AdminStatusesController } from './interface/admin-statuses.controller.js';

@Module({
  controllers: [
    AdminStatusesController,
    AdminStatsController,
    AdminLogController,
    AdminSecurityController,
  ],
  providers: [
    AdminJournal,
    { provide: ADMIN_STATS_STORE, useClass: PrismaAdminStatsStore },
    {
      provide: AdminStatsService,
      inject: [ADMIN_STATS_STORE],
      useFactory: (store: AdminStatsStore) => new AdminStatsService(store),
    },
    { provide: ADMIN_STATUSES_STORE, useClass: PrismaAdminStatusesStore },
    {
      provide: AdminStatusesService,
      inject: [ADMIN_STATUSES_STORE],
      useFactory: (store: AdminStatusesStore) => new AdminStatusesService(store),
    },
    {
      provide: StatusGenerator,
      inject: [AI, ADMIN_STATUSES_STORE],
      useFactory: (ai: AiProviders, store: AdminStatusesStore) =>
        new StatusGenerator(ai.llm, store),
    },
  ],
})
export class AdminModule {}
