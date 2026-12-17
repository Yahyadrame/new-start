import { describe, expect, it, vi } from 'vitest';
import type { AdminJournal } from '../../../shared/journal/admin-journal.js';
import { AdminLogController } from './admin-log.controller.js';

describe('AdminLogController', () => {
  it('transmet le filtre validé et refuse le reste', () => {
    const page = vi.fn();
    const controller = new AdminLogController({ page } as unknown as AdminJournal);
    controller.page({ action: 'import' });
    expect(page).toHaveBeenCalledWith({ action: 'import' });
    expect(() => controller.page({ action: 'x' })).toThrow();
  });
});
