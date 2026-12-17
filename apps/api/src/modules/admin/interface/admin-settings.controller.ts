import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AdminSettingsService } from '../application/admin-settings.js';

/** Réglages de la console, en lecture seule. */
@Controller('admin/settings')
@UseGuards(AccessGuard, AdminGuard)
export class AdminSettingsController {
  constructor(@Inject(AdminSettingsService) private readonly settings: AdminSettingsService) {}

  @Get('limits')
  limits() {
    return this.settings.getLimits();
  }

  @Get('admins')
  admins() {
    return this.settings.admins();
  }
}
