import { Module } from '@nestjs/common';
import type { AiProviders } from '@newstart/ai';
import { AI } from '../../shared/ai/ai.module.js';
import { PrismaService } from '../../shared/prisma/prisma.service.js';
import { NameLinesService } from './application/name-lines.js';
import { SceneTranslateService } from './application/scene-translate.js';
import { SceneService } from './application/scene.js';
import { SERIES_STORE, SeriesService, type SeriesStore } from './application/series.js';
import { loadEpisodes } from '../../shared/content/episode-content.js';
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
    {
      provide: NameLinesService,
      inject: [SeriesService, AI, PrismaService],
      useFactory: (series: SeriesService, ai: AiProviders, db: PrismaService) =>
        new NameLinesService(
          series,
          ai.tts,
          async (userId) =>
            (
              await db.user.findUniqueOrThrow({
                where: { id: userId },
                select: { firstName: true },
              })
            ).firstName,
          loadEpisodes(),
        ),
    },
    {
      provide: SceneTranslateService,
      inject: [SeriesService, AI],
      useFactory: (series: SeriesService, ai: AiProviders) =>
        new SceneTranslateService(series, ai.llm),
    },
    {
      provide: SceneService,
      inject: [SeriesService, AI, PrismaService],
      useFactory: (series: SeriesService, ai: AiProviders, db: PrismaService) =>
        new SceneService(
          series,
          ai.llm,
          (userId) =>
            db.user.findUniqueOrThrow({
              where: { id: userId },
              select: { firstName: true, level: true },
            }),
          loadEpisodes(),
        ),
    },
  ],
})
export class SeriesModule {}
