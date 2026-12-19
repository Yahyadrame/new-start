import { Module } from '@nestjs/common';
import { SURPRISES_STORE, SurprisesService, type SurprisesStore } from './application/surprises.js';
import { AdminJournal } from '../../shared/journal/admin-journal.js';
import { PrismaSurprisesStore } from './infrastructure/prisma-surprises.store.js';
import { AdminSurprisesController, SurprisesController } from './interface/surprises.controller.js';

@Module({
  controllers: [SurprisesController, AdminSurprisesController],
  providers: [
    AdminJournal,
    { provide: SURPRISES_STORE, useClass: PrismaSurprisesStore },
    {
      provide: SurprisesService,
      inject: [SURPRISES_STORE, AdminJournal],
      useFactory: (store: SurprisesStore, journal: AdminJournal) =>
        new SurprisesService(store, journal),
    },
  ],
})
export class SurprisesModule {}
