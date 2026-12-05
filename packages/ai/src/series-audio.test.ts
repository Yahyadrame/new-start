import { describe, expect, it, vi } from 'vitest';
import { ProviderError } from './providers/http.js';
import { episodeClips, generateClips } from './series-audio.js';

const episode = {
  id: 's1e01',
  lines: [
    { speaker: 'jade', en: 'Hey!' },
    { speaker: 'toi', en: "I'm [prénom]." },
    { speaker: 'toi', en: 'Hi!' },
  ],
  expressions: [{ en: 'Hey!' }, { en: 'Nice to meet you.' }],
};

describe('episodeClips', () => {
  it('écarte [prénom] et les doublons ; les expressions ont la voix de Jade', () => {
    const clips = episodeClips(episode);
    expect(clips.map((c) => [c.speaker, c.text])).toEqual([
      ['jade', 'Hey!'],
      ['toi', 'Hi!'],
      ['jade', 'Nice to meet you.'],
    ]);
    expect(clips[0]?.file).toMatch(/^s1e01\/[0-9a-f]{10}\.mp3$/);
  });
});

describe('generateClips', () => {
  const clips = episodeClips(episode);

  it('saute ce qui est déjà enregistré et complète la liste', async () => {
    const manifest: Record<string, string> = { 'Hey!': '/audio/vieux.mp3' };
    const make = vi.fn().mockResolvedValue(undefined);
    await expect(generateClips(clips, manifest, make)).resolves.toBe('complete');
    expect(make).toHaveBeenCalledTimes(2);
    expect(manifest['Hey!']).toBe('/audio/vieux.mp3');
    expect(manifest['Hi!']).toBe(`/audio/${clips[1]?.file}`);
  });

  it('s’arrête au quota en gardant ce qui est fait', async () => {
    const manifest: Record<string, string> = {};
    const make = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValue(new ProviderError('gemini', 429, 'quota'));
    await expect(generateClips(clips, manifest, make)).resolves.toBe('quota');
    expect(Object.keys(manifest)).toEqual(['Hey!']);
  });

  it('laisse remonter les autres erreurs', async () => {
    const make = vi.fn().mockRejectedValue(new ProviderError('gemini', 400, 'refus'));
    await expect(generateClips(clips, {}, make)).rejects.toThrow('HTTP 400');
  });
});
