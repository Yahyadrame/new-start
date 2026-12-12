import { Module } from '@nestjs/common';
import {
  ADMIN_STATUSES_STORE,
  AdminStatusesService,
  type AdminStatusesStore,
} from './application/admin-statuses.js';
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
  ],
})
export class AdminModule {}
