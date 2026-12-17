import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { AccessGuard } from '../../../shared/auth/access.guard.js';
import { AdminGuard } from '../../../shared/auth/admin.guard.js';
import { AdminTodoService } from '../application/admin-todo.js';

/** Ce qui attend l'équipe : des compteurs pour le tableau de bord. */
@Controller('admin/todo')
@UseGuards(AccessGuard, AdminGuard)
export class AdminTodoController {
  constructor(@Inject(AdminTodoService) private readonly todo: AdminTodoService) {}

  @Get()
  get() {
    return this.todo.todo();
  }
}
