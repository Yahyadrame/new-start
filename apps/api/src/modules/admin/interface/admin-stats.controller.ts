import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { adminStatsQuery } from '@newstart/shared';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminStatsService } from '../application/admin-stats.js';

/** Chiffres de l'appli, réservés à l'équipe. */
@Controller('admin/stats')
@UseGuards(AccessGuard, AdminGuard)
export class AdminStatsController {
  constructor(@Inject(AdminStatsService) private readonly stats: AdminStatsService) {}

  @Get('overview')
  overview() {
    return this.stats.overview();
  }

  @Get('daily')
  daily(@Query() query: unknown) {
    return this.stats.daily(parseBody(adminStatsQuery, query).days);
  }

  @Get('retention')
  retention(@Query() query: unknown) {
    return this.stats.retention(parseBody(adminStatsQuery, query).days);
  }

  @Get('breakdown')
  breakdown() {
    return this.stats.breakdown();
  }
}
