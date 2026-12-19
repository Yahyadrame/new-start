import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { surpriseInput } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { SurprisesService } from '../application/surprises.js';

/** L'expression du jour, pour tout élève connecté. */
@Controller('surprises')
@UseGuards(AccessGuard)
export class SurprisesController {
  constructor(@Inject(SurprisesService) private readonly surprises: SurprisesService) {}

  @Get('today')
  today() {
    return this.surprises.today();
  }
}

/** Gestion des expressions du jour, réservée à l'équipe. */
@Controller('admin/surprises')
@UseGuards(AccessGuard, AdminGuard)
export class AdminSurprisesController {
  constructor(@Inject(SurprisesService) private readonly surprises: SurprisesService) {}

  @Get()
  all() {
    return this.surprises.all();
  }

  @Post()
  create(@CurrentUserId() userId: string, @Body() body: unknown) {
    return this.surprises.create(userId, parseBody(surpriseInput, body));
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ): Promise<void> {
    await this.surprises.update(userId, id, parseBody(surpriseInput, body));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.surprises.remove(userId, id);
  }
}
