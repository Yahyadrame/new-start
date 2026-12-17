import { Body, Controller, Get, Inject, Put, UseGuards } from '@nestjs/common';
import { adminMaintenanceBody } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminMaintenanceService } from '../application/admin-maintenance.js';
import { AdminSettingsService } from '../application/admin-settings.js';

/** Réglages de la console, ; la maintenance est le seul réglage modifiable. */
@Controller('admin/settings')
@UseGuards(AccessGuard, AdminGuard)
export class AdminSettingsController {
  constructor(
    @Inject(AdminSettingsService) private readonly settings: AdminSettingsService,
    @Inject(AdminMaintenanceService) private readonly maintenance: AdminMaintenanceService,
  ) {}

  @Get('limits')
  limits() {
    return this.settings.getLimits();
  }

  @Get('admins')
  admins() {
    return this.settings.admins();
  }

  @Get('maintenance')
  getMaintenance() {
    return this.maintenance.get();
  }

  @Put('maintenance')
  setMaintenance(@CurrentUserId() adminId: string, @Body() body: unknown) {
    return this.maintenance.set(adminId, parseBody(adminMaintenanceBody, body).enabled);
  }
}
