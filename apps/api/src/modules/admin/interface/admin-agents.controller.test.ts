import { describe, expect, it, vi } from 'vitest';
import type { AdminAgentsService } from '../application/admin-agents.js';
import { AdminAgentsController } from './admin-agents.controller.js';

describe('AdminAgentsController', () => {
  const setActive = vi.fn();
  const overview = vi.fn().mockResolvedValue({ agents: [] });
  const controller = new AdminAgentsController({
    setActive,
    overview,
  } as unknown as AdminAgentsService);

  it('rend la vue d’ensemble', async () => {
    expect(await controller.overview()).toEqual({ agents: [] });
  });

  it('active un contact au nom de l’admin, refuse un corps invalide', async () => {
    await controller.setActive('boss', 'jade', { isActive: false });
    expect(setActive).toHaveBeenCalledWith('boss', 'jade', false);
    await expect(controller.setActive('boss', 'jade', { isActive: 'non' })).rejects.toThrow();
  });
});
