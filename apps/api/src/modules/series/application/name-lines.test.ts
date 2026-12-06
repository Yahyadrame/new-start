import { readFileSync } from 'node:fs';
import type { TtsProvider } from '@newstart/ai';
import { Episode, SEASON_1_EPISODE_IDS } from '@newstart/shared';
import { describe, expect, it, vi } from 'vitest';
import { NameLinesService } from './name-lines.js';

const episodes = new Map(
  SEASON_1_EPISODE_IDS.map((id) => {
    const url = new URL(`../../../../../../content/series/s1/${id.slice(2)}.json`, import.meta.url);
    return [id, Episode.parse(JSON.parse(readFileSync(url, 'utf8')))];
  }),
);
const wav = { audio: new Uint8Array([1, 2, 3]), mimeType: 'audio/wav' };

function setup(synthesize = vi.fn().mockResolvedValue(wav)) {
  const season = vi.fn().mockResolvedValue({
    episodes: [
      { id: 's1e01', status: 'available' },
      { id: 's1e02', status: 'available' },
      { id: 's1e07', status: 'locked' },
    ],
  });
  const tts = { name: 'test', synthesize } as TtsProvider;
  return {
    synthesize,
    service: new NameLinesService({ season }, tts, async () => 'Awa', episodes),
  };
}

describe('NameLinesService', () => {
  it('dit la réplique avec le prénom, voix « Toi »', async () => {
    const { service, synthesize } = setup();
    const result = await service.lines('u1', 's1e01');
    expect(result).toEqual({
      lines: [{ text: "I'm Awa. Nice to meet you too.", audio: 'AQID', mimeType: 'audio/wav' }],
    });
    expect(synthesize).toHaveBeenCalledWith({
      text: "I'm Awa. Nice to meet you too.",
      voice: 'Puck',
    });
  });

  it('ne refait pas la même voix deux fois', async () => {
    const { service, synthesize } = setup();
    await service.lines('u1', 's1e01');
    await service.lines('u2', 's1e01');
    expect(synthesize).toHaveBeenCalledTimes(1);
  });

  it('rend une liste vide sans ligne au prénom', async () => {
    const { service, synthesize } = setup();
    expect(await service.lines('u1', 's1e02')).toEqual({ lines: [] });
    expect(synthesize).not.toHaveBeenCalled();
  });

  it('laisse la voix du téléphone si la synthèse échoue ou est factice', async () => {
    expect(
      await setup(vi.fn().mockRejectedValue(new Error('429'))).service.lines('u', 's1e01'),
    ).toEqual({
      lines: [],
    });
    const fake = vi.fn().mockResolvedValue({ audio: new Uint8Array(), mimeType: 'audio/fake' });
    expect(await setup(fake).service.lines('u', 's1e01')).toEqual({ lines: [] });
  });

  it('refuse un épisode fermé et ignore un épisode inconnu', async () => {
    const { service } = setup();
    expect(await service.lines('u', 's1e07')).toBe('locked');
    expect(await service.lines('u', 's9e99')).toBeNull();
  });
});
