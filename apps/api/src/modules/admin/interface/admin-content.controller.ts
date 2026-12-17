import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AdminContentService } from '../application/admin-content.js';

const cursor = (value?: string) => {
  const n = Number(value);
  return value !== undefined && Number.isInteger(n) && n >= 0 ? n : null;
};

/** Mots, expressions et épisodes : consultation seulement. */
@Controller('admin/content')
@UseGuards(AccessGuard, AdminGuard)
export class AdminContentController {
  constructor(@Inject(AdminContentService) private readonly content: AdminContentService) {}

  @Get('words')
  words(@Query('q') q?: string, @Query('cursor') after?: string) {
    return this.content.words(q ?? '', cursor(after));
  }

  @Get('expressions')
  expressions(@Query('q') q?: string, @Query('cursor') after?: string) {
    return this.content.expressions(q ?? '', cursor(after));
  }

  @Get('episodes')
  episodes() {
    return this.content.episodes();
  }
}
