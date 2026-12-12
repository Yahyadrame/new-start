import {
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { StatusesService } from '../application/statuses.js';

@Controller('statuses')
@UseGuards(AccessGuard)
export class StatusesController {
  constructor(@Inject(StatusesService) private readonly statuses: StatusesService) {}

  /** Les statuts du jour des contacts, ceux pas encore vus en premier. */
  @Get()
  list(@CurrentUserId() userId: string) {
    return this.statuses.list(userId);
  }

  /** Note que la personne a vu ce statut ; sans effet si c'est déjà fait. */
  @Post(':postId/view')
  @HttpCode(204)
  async view(
    @CurrentUserId() userId: string,
    @Param('postId', ParseUUIDPipe) postId: string,
  ): Promise<void> {
    await this.statuses.markViewed(userId, postId);
  }
}
