import type { AdminTodo } from '@newstart/shared';

export const ADMIN_TODO_STORE = Symbol('ADMIN_TODO_STORE');

export interface AdminTodoStore {
  draftStatuses(): Promise<number>;
  /** Les annonces dont le début est après `now`. */
  plannedAnnouncements(now: Date): Promise<number>;
}

export class AdminTodoService {
  constructor(private readonly store: AdminTodoStore) {}

  async todo(now = new Date()): Promise<AdminTodo> {
    const [draftStatuses, plannedAnnouncements] = await Promise.all([
      this.store.draftStatuses(),
      this.store.plannedAnnouncements(now),
    ]);
    return { draftStatuses, plannedAnnouncements };
  }
}
