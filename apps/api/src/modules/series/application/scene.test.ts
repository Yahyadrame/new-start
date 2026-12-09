import { readFileSync } from 'node:fs';
import { HttpException } from '@nestjs/common';
import { DISTRESS_REPLY_FR, type LlmProvider } from '@newstart/ai';
import { Episode, SEASON_1_EPISODE_IDS, type SceneRequest } from '@newstart/shared';
import { describe, expect, it, vi } from 'vitest';
import { SCENE_REPLIES_PER_DAY, SceneService } from './scene.js';

// Les vrais épisodes, lus ici : l'application ne dépend pas de l'infrastructure.
const episodes = new Map(
  SEASON_1_EPISODE_IDS.map((id) => {
    const url = new URL(`../../../../../../content/series/s1/${id.slice(2)}.json`, import.meta.url);
    return [id, Episode.parse(JSON.parse(readFileSync(url, 'utf8')))];
  }),
);
const answer = (reply = 'Nice!') => ({ text: JSON.stringify({ reply, fix: null }) });

function setup(complete = vi.fn().mockResolvedValue(answer())) {
  let now = new Date('2026-12-05T10:00:00Z');
  const season = vi.fn().mockResolvedValue({
    episodes: [
      { id: 's1e01', status: 'done' },
      { id: 's1e05', status: 'available' },
      { id: 's1e07', status: 'locked' },
    ],
  });
  const service = new SceneService(
    { season },
    { name: 'test', complete } as LlmProvider,
    async () => ({ firstName: 'Awa', level: 'A1' }),
    episodes,
    () => now,
    async () => {},
  );
  return { service, complete, tomorrow: () => (now = new Date('2026-12-06T10:00:00Z')) };
}

const request = (
  replies = 1,
  step: SceneRequest['step'] = 'act',
  text = 'Hello',
): SceneRequest => ({
  step,
  turns: Array.from({ length: replies }, () => [
    { role: 'ai' as const, text: 'Hi!' },
    { role: 'user' as const, text },
  ]).flat(),
});

const failure = async (run: Promise<unknown>) => {
  const error = await run.then(
    () => null,
    (e: unknown) => e as HttpException,
  );
  return error && [error.getStatus(), (error.getResponse() as { code: string }).code];
};

describe('SceneService', () => {
  it('rend la réplique du personnage', async () => {
    const { service, complete } = setup();
    expect(await service.reply('u1', 's1e01', request())).toEqual({
      speaker: 'jade',
      reply: 'Nice!',
      fix: null,
    });
    const sent = complete.mock.calls[0]?.[0];
    expect(sent.messages).toEqual([
      // L'ouverture vient de l'épisode, jamais du client.
      { role: 'assistant', content: episodes.get('s1e01')?.roleplay.opening },
      { role: 'user', content: 'Hello' },
    ]);
    expect(sent.system).toContain('Awa');
    // Les répliques déjà dites par le personnage sont rappelées dans le prompt.
    expect(sent.system).toContain(`- "${episodes.get('s1e01')?.roleplay.opening.slice(0, 40)}`);
  });

  it('ignore un épisode inconnu ou fermé sans appeler l’IA', async () => {
    const { service, complete } = setup();
    expect(await service.reply('u1', 's9e09', request())).toBeNull();
    expect(await service.reply('u1', 's1e07', request())).toBe('locked');
    expect(complete).not.toHaveBeenCalled();
  });

  it('fait parler les personnages à tour de rôle', async () => {
    const { service } = setup();
    expect(await service.reply('u1', 's1e05', request(1))).toMatchObject({ speaker: 'sam' });
    expect(await service.reply('u1', 's1e05', request(3))).toMatchObject({ speaker: 'jade' });
  });

  it('demande de conclure à la dernière réponse de l’étape', async () => {
    const { service, complete } = setup();
    for (const [replies, step] of [
      [3, 'act'],
      [4, 'act'],
      [3, 'free'],
    ] as const) {
      await service.reply('u1', 's1e01', request(replies, step));
    }
    const last = complete.mock.calls.map(([r]) => r.system.includes('last line of the scene'));
    expect(last).toEqual([false, true, true]);
  });

  it('répond à la détresse sans IA', async () => {
    const { service, complete } = setup();
    expect(await service.reply('u1', 's1e01', request(1, 'act', 'I want to kill myself'))).toEqual({
      speaker: 'jade',
      reply: DISTRESS_REPLY_FR,
      fix: null,
      support: true,
    });
    expect(complete).not.toHaveBeenCalled();
  });

  it('reste arrêtée après une détresse dans un tour précédent', async () => {
    const { service, complete } = setup();
    const { turns } = request(2);
    turns[1] = { role: 'user', text: 'I want to kill myself' };
    expect(await service.reply('u1', 's1e01', { step: 'act', turns })).toMatchObject({
      support: true,
    });
    expect(complete).not.toHaveBeenCalled();
  });

  it('rend 503 si la réplique reste refusée ou si l’IA échoue', async () => {
    const blocked = setup(vi.fn().mockResolvedValue(answer('I love you.')));
    expect(await failure(blocked.service.reply('u1', 's1e01', request()))).toEqual([
      503,
      'AI_UNAVAILABLE',
    ]);
    expect(blocked.complete).toHaveBeenCalledTimes(2);
    const broken = setup(vi.fn().mockRejectedValue(new Error('secret Hello')));
    const run = broken.service.reply('u1', 's1e01', request());
    await expect(run).rejects.toThrow(/^(?!.*Hello).*$/);
  });

  it('limite les réponses par jour', async () => {
    const { service, tomorrow } = setup();
    for (let i = 0; i < SCENE_REPLIES_PER_DAY; i++) await service.reply('u1', 's1e01', request());
    expect(await failure(service.reply('u1', 's1e01', request()))).toEqual([
      429,
      'SCENE_DAILY_LIMIT',
    ]);
    expect(await service.reply('u2', 's1e01', request())).toMatchObject({ reply: 'Nice!' });
    tomorrow();
    expect(await service.reply('u1', 's1e01', request())).toMatchObject({ reply: 'Nice!' });
  });
});
