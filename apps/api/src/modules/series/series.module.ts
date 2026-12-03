import { Module } from '@nestjs/common';
import { SERIES_STORE, SeriesService, type SeriesStore } from './application/series.js';
import { PrismaSeriesStore } from './infrastructure/prisma-series.store.js';
import { SeriesController } from './interface/series.controller.js';

@Module({
  controllers: [SeriesController],
  providers: [
    { provide: SERIES_STORE, useClass: PrismaSeriesStore },
    {
      provide: SeriesService,
      inject: [SERIES_STORE],
      useFactory: (store: SeriesStore) => new SeriesService(store),
    },
  ],
})
export class SeriesModule {}
