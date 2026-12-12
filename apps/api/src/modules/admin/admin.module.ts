import { Module } from '@nestjs/common';
import type { AiProviders } from '@newstart/ai';
import {
  ADMIN_STATUSES_STORE,
  AdminStatusesService,
  type AdminStatusesStore,
} from './application/admin-statuses.js';
import { AI } from '../../shared/ai/ai.module.js';
import { StatusGenerator } from './application/status-generator.js';
import { PrismaAdminStatusesStore } from './infrastructure/prisma-admin-statuses.store.js';
import { AdminStatusesController } from './interface/admin-statuses.controller.js';

@Module({
  controllers: [AdminStatusesController],
  providers: [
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
