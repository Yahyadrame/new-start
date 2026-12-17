import { Body, Controller, Get, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { twoFactorCode } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { AdminGuard, SkipTwoFactor } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AdminJournal } from '../../../shared/journal/admin-journal.js';
import { TwoFactor } from '../../../shared/two-factor/two-factor.js';

/** Réglage et passage de la double authentification : ouvert à un admin qui n'a pas encore donné son code. */
@Controller('admin/security')
@UseGuards(AccessGuard, AdminGuard)
@SkipTwoFactor()
export class AdminSecurityController {
  constructor(
    @Inject(TwoFactor) private readonly twoFactor: TwoFactor,
    @Inject(AdminJournal) private readonly journal: AdminJournal,
  ) {}

  @Get()
  status(@CurrentUserId() userId: string) {
    return this.twoFactor.status(userId);
  }

  @Post('setup')
  setup(@CurrentUserId() userId: string) {
    return this.twoFactor.begin(userId);
  }

  @Post('confirm')
  @HttpCode(204)
  async confirm(@CurrentUserId() userId: string, @Body() body: unknown): Promise<void> {
    await this.twoFactor.confirm(userId, parseBody(twoFactorCode, body).code);
    await this.journal.record(userId, 'security', 'Double authentification activée');
  }

  @Post('verify')
  @HttpCode(204)
  async verify(@CurrentUserId() userId: string, @Body() body: unknown): Promise<void> {
    await this.twoFactor.verify(userId, parseBody(twoFactorCode, body).code);
  }

  @Post('disable')
  @HttpCode(204)
  async disable(@CurrentUserId() userId: string, @Body() body: unknown): Promise<void> {
    await this.twoFactor.disable(userId, parseBody(twoFactorCode, body).code);
    await this.journal.record(userId, 'security', 'Double authentification retirée');
  }
}
