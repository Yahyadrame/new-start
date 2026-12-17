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
import {
  ADMIN_USERS_STORE,
  AdminUsersService,
  type AdminUsersStore,
} from './application/admin-users.js';
import { PrismaAdminUsersStore } from './infrastructure/prisma-admin-users.store.js';
import { AdminUsersController } from './interface/admin-users.controller.js';
import {
  ADMIN_AGENTS_STORE,
  AdminAgentsService,
  type AdminAgentsStore,
} from './application/admin-agents.js';
import { PrismaAdminAgentsStore } from './infrastructure/prisma-admin-agents.store.js';
import { AdminAgentsController } from './interface/admin-agents.controller.js';
import { loadEpisodes } from '../../shared/content/episode-content.js';
import {
  ADMIN_CONTENT_STORE,
  AdminContentService,
  type AdminContentStore,
} from './application/admin-content.js';
import { PrismaAdminContentStore } from './infrastructure/prisma-admin-content.store.js';
import { AdminContentController } from './interface/admin-content.controller.js';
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
    AdminUsersController,
    AdminAgentsController,
    AdminContentController,
  ],
  providers: [
    { provide: ADMIN_CONTENT_STORE, useClass: PrismaAdminContentStore },
    {
      provide: AdminContentService,
      inject: [ADMIN_CONTENT_STORE],
      useFactory: (store: AdminContentStore) =>
        new AdminContentService(
          store,
          [...loadEpisodes().values()].map(({ id, title }) => ({ id, title })),
        ),
    },
    { provide: ADMIN_AGENTS_STORE, useClass: PrismaAdminAgentsStore },
    {
      provide: AdminAgentsService,
      inject: [ADMIN_AGENTS_STORE, AdminJournal],
      useFactory: (store: AdminAgentsStore, journal: AdminJournal) =>
        new AdminAgentsService(store, journal),
    },
    { provide: ADMIN_USERS_STORE, useClass: PrismaAdminUsersStore },
    {
      provide: AdminUsersService,
      inject: [ADMIN_USERS_STORE, AdminJournal],
      useFactory: (store: AdminUsersStore, journal: AdminJournal) =>
        new AdminUsersService(store, journal),
    },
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
