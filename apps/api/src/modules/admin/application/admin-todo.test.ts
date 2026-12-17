import { describe, expect, it, vi } from 'vitest';
import { AdminTodoService } from './admin-todo.js';

describe('AdminTodoService', () => {
  it('compte les brouillons et les annonces programmées à une date donnée', async () => {
    const store = {
      draftStatuses: vi.fn().mockResolvedValue(12),
      plannedAnnouncements: vi.fn().mockResolvedValue(2),
    };
    const now = new Date('2026-12-17T10:00:00Z');
    expect(await new AdminTodoService(store).todo(now)).toEqual({
      draftStatuses: 12,
      plannedAnnouncements: 2,
    });
    expect(store.plannedAnnouncements).toHaveBeenCalledWith(now);
  });
});
