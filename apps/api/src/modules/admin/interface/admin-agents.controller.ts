import { Body, Controller, Get, HttpCode, Inject, Param, Patch, UseGuards } from '@nestjs/common';
import { adminAgentPatch } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminAgentsService } from '../application/admin-agents.js';

/** Les contacts IA et les thèmes : lecture, et activation d'un contact. */
@Controller('admin/agents')
@UseGuards(AccessGuard, AdminGuard)
export class AdminAgentsController {
  constructor(@Inject(AdminAgentsService) private readonly agents: AdminAgentsService) {}

  @Get()
  overview() {
    return this.agents.overview();
  }

  @Patch(':slug')
  @HttpCode(204)
  async setActive(
    @CurrentUserId() adminId: string,
    @Param('slug') slug: string,
    @Body() body: unknown,
  ): Promise<void> {
    await this.agents.setActive(adminId, slug, parseBody(adminAgentPatch, body).isActive);
  }
}
