import { describe, expect, it, vi } from 'vitest';
import type { AdminTodoService } from '../application/admin-todo.js';
import { AdminTodoController } from './admin-todo.controller.js';

describe('AdminTodoController', () => {
  it('rend les compteurs', async () => {
    const todo = vi.fn().mockResolvedValue({ draftStatuses: 1, plannedAnnouncements: 0 });
    expect(await new AdminTodoController({ todo } as unknown as AdminTodoService).get()).toEqual({
      draftStatuses: 1,
      plannedAnnouncements: 0,
    });
  });
});
