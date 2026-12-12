import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  adminStatusBatch,
  adminStatusesQuery,
  adminStatusGenerate,
  adminStatusState,
} from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminStatusesService } from '../application/admin-statuses.js';
import { StatusGenerator } from '../application/status-generator.js';

/** Gestion de la banque de statuts, réservée à l'équipe. */
@Controller('admin/statuses')
@UseGuards(AccessGuard, AdminGuard)
export class AdminStatusesController {
  constructor(
    @Inject(AdminStatusesService) private readonly admin: AdminStatusesService,
    @Inject(StatusGenerator) private readonly generator: StatusGenerator,
  ) {}

  /** Les entrées (50 par page), filtrées par état ou par texte, avec le nombre d'entrées par état. */
  @Get()
  list(@Query() query: unknown) {
    return this.admin.list(parseBody(adminStatusesQuery, query));
  }

  /** Les dernières actions de l'équipe, la plus récente d'abord. */
  @Get('log')
  log() {
    return this.admin.logs();
  }

  /** Import d'un fichier CSV (`Content-Type: text/csv`, même format que `data/statuts/`). */
  @Post('import')
  import(@CurrentUserId() userId: string, @Body() body: unknown) {
    return this.admin.importCsv(userId, body);
  }

  /** Fait écrire des brouillons par l'IA (20 au plus), contrôlés par une seconde requête. */
  @Post('generate')
  generate(@CurrentUserId() userId: string, @Body() body: unknown) {
    return this.generator.generate(userId, parseBody(adminStatusGenerate, body));
  }

  /** Relecture par lots : le même état pour jusqu'à 50 entrées. Rend `{ updated }`. */
  @Patch()
  setStates(@CurrentUserId() userId: string, @Body() body: unknown) {
    const { ids, state } = parseBody(adminStatusBatch, body);
    return this.admin.setStates(userId, ids, state);
  }

  /** Valide, remet en brouillon ou archive une entrée. */
  @Patch(':id')
  @HttpCode(204)
  async setState(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ): Promise<void> {
    await this.admin.setState(userId, id, parseBody(adminStatusState, body).state);
  }
}
