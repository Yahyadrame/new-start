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
import { MaintenanceController } from '../../shared/maintenance/maintenance.controller.js';
import {
  MaintenanceService,
  PrismaMaintenanceStore,
} from '../../shared/maintenance/maintenance.js';
import { AdminMaintenanceService } from './application/admin-maintenance.js';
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
import { aiPrices, type AdminLimits } from '@newstart/shared';
import { ENV, type Env } from '../../config/env.js';
import {
  ADMIN_AI_USAGE_CONFIG,
  ADMIN_AI_USAGE_STORE,
  AdminAiUsageService,
  type AdminAiUsageConfig,
  type AdminAiUsageStore,
} from './application/admin-ai-usage.js';
import { PrismaAdminAiUsageStore } from './infrastructure/prisma-admin-ai-usage.store.js';
import { AdminAiUsageController } from './interface/admin-ai-usage.controller.js';
import {
  ADMIN_PLANS_STORE,
  AdminPlansService,
  type AdminPlansStore,
} from './application/admin-plans.js';
import { PrismaAdminPlansStore } from './infrastructure/prisma-admin-plans.store.js';
import { AdminPlansController } from './interface/admin-plans.controller.js';
import {
  ADMIN_TODO_STORE,
  AdminTodoService,
  type AdminTodoStore,
} from './application/admin-todo.js';
import { PrismaAdminTodoStore } from './infrastructure/prisma-admin-todo.store.js';
import {
  ADMIN_SETTINGS_LIMITS,
  ADMIN_SETTINGS_STORE,
  AdminSettingsService,
  type AdminSettingsStore,
} from './application/admin-settings.js';
import { PrismaAdminSettingsStore } from './infrastructure/prisma-admin-settings.store.js';
import { AdminSettingsController } from './interface/admin-settings.controller.js';
import { AdminTodoController } from './interface/admin-todo.controller.js';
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
    AdminAiUsageController,
    AdminPlansController,
    AdminTodoController,
    AdminSettingsController,
    MaintenanceController,
  ],
  providers: [
    { provide: ADMIN_TODO_STORE, useClass: PrismaAdminTodoStore },
    {
      provide: AdminTodoService,
      inject: [ADMIN_TODO_STORE],
      useFactory: (store: AdminTodoStore) => new AdminTodoService(store),
    },
    PrismaMaintenanceStore,
    {
      provide: MaintenanceService,
      inject: [PrismaMaintenanceStore],
      useFactory: (store: PrismaMaintenanceStore) => new MaintenanceService(store),
    },
    {
      provide: AdminMaintenanceService,
      inject: [MaintenanceService, AdminJournal],
      useFactory: (m: MaintenanceService, journal: AdminJournal) =>
        new AdminMaintenanceService(m, journal),
    },
    { provide: ADMIN_SETTINGS_STORE, useClass: PrismaAdminSettingsStore },
    {
      provide: ADMIN_SETTINGS_LIMITS,
      inject: [ENV],
      useFactory: (env: Env): AdminLimits => ({
        messagesPerDay: env.MESSAGES_PER_DAY,
        voiceEnabled: env.VOICE_MESSAGES_ENABLED,
        voicePerDay: env.VOICE_MESSAGES_PER_DAY,
        photosPerDay: env.PHOTOS_PER_DAY,
        transcriptionsPerDay: env.TRANSCRIPTIONS_PER_DAY,
      }),
    },
    {
      provide: AdminSettingsService,
      inject: [ADMIN_SETTINGS_STORE, ADMIN_SETTINGS_LIMITS],
      useFactory: (store: AdminSettingsStore, limits: AdminLimits) =>
        new AdminSettingsService(store, limits),
    },
    { provide: ADMIN_PLANS_STORE, useClass: PrismaAdminPlansStore },
    {
      provide: AdminPlansService,
      inject: [ADMIN_PLANS_STORE],
      useFactory: (store: AdminPlansStore) => new AdminPlansService(store),
    },
    { provide: ADMIN_AI_USAGE_STORE, useClass: PrismaAdminAiUsageStore },
    {
      provide: ADMIN_AI_USAGE_CONFIG,
      inject: [ENV],
      useFactory: (env: Env): AdminAiUsageConfig => ({
        prices: env.AI_PRICES ? aiPrices.parse(JSON.parse(env.AI_PRICES)) : {},
        currency: env.AI_PRICES_CURRENCY,
        monthlyCap: env.AI_MAX_CALLS_PER_MONTH ? Number(env.AI_MAX_CALLS_PER_MONTH) : null,
      }),
    },
    {
      provide: AdminAiUsageService,
      inject: [ADMIN_AI_USAGE_STORE, ADMIN_AI_USAGE_CONFIG],
      useFactory: (store: AdminAiUsageStore, config: AdminAiUsageConfig) =>
        new AdminAiUsageService(store, config),
    },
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
