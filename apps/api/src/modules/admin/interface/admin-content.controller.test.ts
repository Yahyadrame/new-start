import { describe, expect, it, vi } from 'vitest';
import type { AdminContentService } from '../application/admin-content.js';
import { AdminContentController } from './admin-content.controller.js';

describe('AdminContentController', () => {
  const service = {
    words: vi.fn().mockResolvedValue('w'),
    expressions: vi.fn().mockResolvedValue('e'),
    episodes: vi.fn().mockResolvedValue('p'),
  };
  const controller = new AdminContentController(service as unknown as AdminContentService);

  it('passe la recherche et un curseur entier', async () => {
    expect(await controller.words('hi', '12')).toBe('w');
    expect(service.words).toHaveBeenCalledWith('hi', 12);
    expect(await controller.expressions()).toBe('e');
    expect(service.expressions).toHaveBeenCalledWith('', null);
  });

  it('ignore un curseur qui n’est pas un entier', async () => {
    await controller.words('', 'abc');
    await controller.words('', '-3');
    expect(service.words).toHaveBeenLastCalledWith('', null);
    expect(service.words.mock.calls[0]?.[1]).toBeNull();
  });

  it('rend les épisodes', async () => {
    expect(await controller.episodes()).toBe('p');
  });
});
