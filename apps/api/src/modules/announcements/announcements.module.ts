import { Module } from '@nestjs/common';
import {
  ANNOUNCEMENTS_STORE,
  AnnouncementsService,
  type AnnouncementsStore,
} from './application/announcements.js';
import { AdminJournal } from '../../shared/journal/admin-journal.js';
import { PrismaAnnouncementsStore } from './infrastructure/prisma-announcements.store.js';
import {
  AdminAnnouncementsController,
  AnnouncementsController,
} from './interface/announcements.controller.js';

@Module({
  controllers: [AnnouncementsController, AdminAnnouncementsController],
  providers: [
    AdminJournal,
    { provide: ANNOUNCEMENTS_STORE, useClass: PrismaAnnouncementsStore },
    {
      provide: AnnouncementsService,
      inject: [ANNOUNCEMENTS_STORE, AdminJournal],
      useFactory: (store: AnnouncementsStore, journal: AdminJournal) =>
        new AnnouncementsService(store, journal),
    },
  ],
})
export class AnnouncementsModule {}
