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
import { EpisodeStepDone } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { SeriesService } from '../application/series.js';

const notFound = (message: string) => new NotFoundException({ code: 'NOT_FOUND', message });

@Controller()
@UseGuards(AccessGuard)
export class SeriesController {
  constructor(@Inject(SeriesService) private readonly series: SeriesService) {}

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
    const result = await this.series.complete(userId, id);
    if (result === null) throw notFound('Épisode inconnu.');
    if (result === 'locked') {
      throw new ForbiddenException({
        code: 'EPISODE_LOCKED',
        message: 'Cet épisode n’est pas encore ouvert.',
      });
    }
    return result;
  }
}
