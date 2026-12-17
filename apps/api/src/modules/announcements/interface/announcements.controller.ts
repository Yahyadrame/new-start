import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { announcementInput } from '@newstart/shared';
import { AccessGuard, CurrentUserId } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { parseBody } from '../../../shared/http/validate.js';
import { AnnouncementsService } from '../application/announcements.js';

/** Les annonces en cours, pour tout le monde. */
@Controller('announcements')
@UseGuards(AccessGuard)
export class AnnouncementsController {
  constructor(@Inject(AnnouncementsService) private readonly announcements: AnnouncementsService) {}

  @Get()
  active() {
    return this.announcements.active();
  }

  @Get('banner')
  banner() {
    return this.announcements.banner();
  }

  @Post(':id/view')
  @HttpCode(204)
  async view(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.announcements.view(userId, id);
  }

  @Get('feed')
  feed(@CurrentUserId() userId: string) {
    return this.announcements.feed(userId);
  }

  @Post('read')
  @HttpCode(204)
  async read(@CurrentUserId() userId: string): Promise<void> {
    await this.announcements.markRead(userId);
  }
}

/** Gestion des annonces, réservée à l'équipe. */
@Controller('admin/announcements')
@UseGuards(AccessGuard, AdminGuard)
export class AdminAnnouncementsController {
  constructor(@Inject(AnnouncementsService) private readonly announcements: AnnouncementsService) {}

  @Get()
  all() {
    return this.announcements.all();
  }

  @Post()
  create(@CurrentUserId() userId: string, @Body() body: unknown) {
    return this.announcements.create(userId, parseBody(announcementInput, body));
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ): Promise<void> {
    await this.announcements.update(userId, id, parseBody(announcementInput, body));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.announcements.remove(userId, id);
  }
}
