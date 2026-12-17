import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { adminLogQuery } from '@newstart/shared';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminJournal } from '../../../shared/journal/admin-journal.js';

/** Le journal des actions de l'équipe, 30 lignes par page. */
@Controller('admin/log')
@UseGuards(AccessGuard, AdminGuard)
export class AdminLogController {
  constructor(@Inject(AdminJournal) private readonly journal: AdminJournal) {}

  @Get()
  page(@Query() query: unknown) {
    return this.journal.page(parseBody(adminLogQuery, query));
  }
}
