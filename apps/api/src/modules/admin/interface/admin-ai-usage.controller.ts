import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { aiUsageQuery } from '@newstart/shared';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminAiUsageService } from '../application/admin-ai-usage.js';

/** L'usage et le coût de l'IA : des totaux, jamais une personne ni un message. */
@Controller('admin/ai-usage')
@UseGuards(AccessGuard, AdminGuard)
export class AdminAiUsageController {
  constructor(@Inject(AdminAiUsageService) private readonly usage: AdminAiUsageService) {}

  @Get()
  get(@Query() query: unknown) {
    return this.usage.usage(parseBody(aiUsageQuery, query).days);
  }
}
