import { Controller, Get, Inject, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { adminUsersQuery } from '@newstart/shared';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard, RequireTwoFactor } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminUsersService } from '../application/admin-users.js';

/** Les inscrits, identifiants masqués. Montre des données personnelles : double authentification exigée. */
@Controller('admin/users')
@UseGuards(AccessGuard, AdminGuard)
@RequireTwoFactor()
export class AdminUsersController {
  constructor(@Inject(AdminUsersService) private readonly users: AdminUsersService) {}

  @Get(':id')
  profile(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.profile(id);
  }

  @Get()
  list(@Query() query: unknown) {
    return this.users.list(parseBody(adminUsersQuery, query));
  }
}
