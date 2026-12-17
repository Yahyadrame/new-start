import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AdminPlansService } from '../application/admin-plans.js';

/** Les offres d'abonnement, en lecture seule. */
@Controller('admin/plans')
@UseGuards(AccessGuard, AdminGuard)
export class AdminPlansController {
  constructor(@Inject(AdminPlansService) private readonly plans: AdminPlansService) {}

  @Get()
  list() {
    return this.plans.list();
  }
}
