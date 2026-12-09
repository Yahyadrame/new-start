import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { EpisodeStepDone, SceneRequest, SceneTranslateRequest } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { NameLinesService } from '../application/name-lines.js';
import { SceneTranslateService } from '../application/scene-translate.js';
import { SceneService } from '../application/scene.js';
import { SeriesService } from '../application/series.js';

const notFound = (message: string) => new NotFoundException({ code: 'NOT_FOUND', message });

/** Traduit les deux refus communs des routes d'un épisode. */
function opened<T>(result: T | 'locked' | null): T {
  if (result === null) throw notFound('Épisode inconnu.');
  if (result === 'locked') {
    throw new ForbiddenException({
      code: 'EPISODE_LOCKED',
      message: 'Cet épisode n’est pas encore ouvert.',
    });
  }
  return result;
}

@Controller()
@UseGuards(AccessGuard)
export class SeriesController {
  constructor(
    @Inject(SeriesService) private readonly series: SeriesService,
    @Inject(SceneService) private readonly scenes: SceneService,
    @Inject(SceneTranslateService) private readonly translations: SceneTranslateService,
    @Inject(NameLinesService) private readonly nameLines: NameLinesService,
  ) {}

  @Get('series/:season')
  season(@CurrentUserId() userId: string, @Param('season') season: string) {
    // ponytail: une seule saison ; une table des saisons quand la deuxième existera.
    if (season !== 's1') throw notFound('Saison inconnue.');
    return this.series.season(userId);
  }

  @Post('episodes/:id/progress')
  @HttpCode(200)
  async progress(@CurrentUserId() userId: string, @Param('id') id: string, @Body() body: unknown) {
    parseBody(EpisodeStepDone, body);
    return opened(await this.series.complete(userId, id));
  }

  @Post('episodes/:id/scene')
  @HttpCode(200)
  async scene(@CurrentUserId() userId: string, @Param('id') id: string, @Body() body: unknown) {
    return opened(await this.scenes.reply(userId, id, parseBody(SceneRequest, body)));
  }

  @Post('episodes/:id/translate')
  @HttpCode(200)
  async translate(@CurrentUserId() userId: string, @Param('id') id: string, @Body() body: unknown) {
    return opened(
      await this.translations.translate(userId, id, parseBody(SceneTranslateRequest, body)),
    );
  }

  @Post('episodes/:id/name-lines')
  @HttpCode(200)
  async lines(@CurrentUserId() userId: string, @Param('id') id: string) {
    return opened(await this.nameLines.lines(userId, id));
  }
}
