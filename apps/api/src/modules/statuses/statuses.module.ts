import { Module } from '@nestjs/common';
import { STATUSES_STORE, StatusesService, type StatusesStore } from './application/statuses.js';
import { PrismaStatusesStore } from './infrastructure/prisma-statuses.store.js';
import { StatusesController } from './interface/statuses.controller.js';

@Module({
  controllers: [StatusesController],
  providers: [
    { provide: STATUSES_STORE, useClass: PrismaStatusesStore },
    {
      provide: StatusesService,
      inject: [STATUSES_STORE],
      useFactory: (store: StatusesStore) => new StatusesService(store),
    },
  ],
})
export class StatusesModule {}
