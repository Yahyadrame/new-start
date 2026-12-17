import {
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { adminUsersQuery } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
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

  @Post(':id/suspend')
  @HttpCode(204)
  async suspend(
    @CurrentUserId() adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.users.suspend(adminId, id);
  }

  @Post(':id/reactivate')
  @HttpCode(204)
  async reactivate(
    @CurrentUserId() adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.users.reactivate(adminId, id);
  }

  @Get()
  list(@Query() query: unknown) {
    return this.users.list(parseBody(adminUsersQuery, query));
  }
}
