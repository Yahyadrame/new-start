import { HttpException } from '@nestjs/common';
import type { LlmProvider } from '@newstart/ai';
import { describe, expect, it, vi } from 'vitest';
import { SCENE_TRANSLATIONS_PER_DAY, SceneTranslateService } from './scene-translate.js';

function setup(complete = vi.fn().mockResolvedValue({ text: ' Salut ! ' })) {
  const now = new Date('2026-12-09T10:00:00Z');
  const season = vi.fn().mockResolvedValue({
    episodes: [
      { id: 's1e01', status: 'done' },
      { id: 's1e07', status: 'locked' },
    ],
  });
  const service = new SceneTranslateService(
    { season },
    { name: 'test', complete } as LlmProvider,
    () => now,
    async () => {},
  );
  return { service, complete };
}

const hi = { text: 'Hi!', to: 'fr' as const };
const code = async (run: Promise<unknown>) => {
  const error = (await run.then(
    () => null,
    (e: unknown) => e,
  )) as HttpException;
  return [error.getStatus(), (error.getResponse() as { code: string }).code];
};

describe('SceneTranslateService', () => {
  it('traduit vers le français, puis vers l’anglais', async () => {
    const { service, complete } = setup();
    expect(await service.translate('u1', 's1e01', hi)).toEqual({ text: 'Salut !' });
    await service.translate('u1', 's1e01', { text: 'Salut', to: 'en' });
    expect(complete.mock.calls[0]?.[0].system).toContain('en français');
    expect(complete.mock.calls[1]?.[0].system).toContain('into natural, simple spoken English');
    expect(complete.mock.calls[0]?.[0].messages).toEqual([{ role: 'user', content: 'Hi!' }]);
  });

  it('ignore un épisode inconnu ou fermé sans appeler l’IA', async () => {
    const { service, complete } = setup();
    expect(await service.translate('u1', 's9e09', hi)).toBeNull();
    expect(await service.translate('u1', 's1e07', hi)).toBe('locked');
    expect(complete).not.toHaveBeenCalled();
  });

  it('refuse après la limite du jour', async () => {
    const { service } = setup();
    for (let i = 0; i < SCENE_TRANSLATIONS_PER_DAY; i++) await service.translate('u1', 's1e01', hi);
    expect(await code(service.translate('u1', 's1e01', hi))).toEqual([429, 'SCENE_DAILY_LIMIT']);
    expect(await service.translate('u2', 's1e01', hi)).toEqual({ text: 'Salut !' });
  });

  it('rend 503 si l’IA est factice, vide ou en panne', async () => {
    for (const complete of [
      vi.fn().mockResolvedValue({ text: 'x', fake: true }),
      vi.fn().mockResolvedValue({ text: '  ' }),
      vi.fn().mockRejectedValue(new Error('boom')),
    ]) {
      const { service } = setup(complete);
      expect(await code(service.translate('u1', 's1e01', hi))).toEqual([503, 'AI_UNAVAILABLE']);
    }
  });
});
