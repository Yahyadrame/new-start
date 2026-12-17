import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../shared/prisma/prisma.service.js';
import { PrismaAdminTodoStore } from './prisma-admin-todo.store.js';

describe('PrismaAdminTodoStore', () => {
  it('compte les statuts en brouillon et les annonces qui commencent plus tard', async () => {
    const db = {
      statusItem: { count: vi.fn().mockResolvedValue(4) },
      announcement: { count: vi.fn().mockResolvedValue(1) },
    };
    const store = new PrismaAdminTodoStore(db as unknown as PrismaService);
    const now = new Date('2026-12-17T10:00:00Z');
    expect(await store.draftStatuses()).toBe(4);
    expect(await store.plannedAnnouncements(now)).toBe(1);
    expect(db.statusItem.count).toHaveBeenCalledWith({ where: { state: 'DRAFT' } });
    expect(db.announcement.count).toHaveBeenCalledWith({ where: { startsAt: { gt: now } } });
  });
});
