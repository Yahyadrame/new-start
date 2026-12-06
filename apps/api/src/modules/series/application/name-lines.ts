import { Logger } from '@nestjs/common';
import type { TtsProvider } from '@newstart/ai';
import type { Episode, NameLinesReply } from '@newstart/shared';
import type { SeriesService } from './series.js';

// Les seules voix validées par le porteur (comme `packages/ai/scripts/gen-audio.ts`).
const VOICES: Partial<Record<string, string>> = { jade: 'Kore', toi: 'Puck' };

const log = new Logger('NameLines');

/** Dit à voix haute les répliques qui contiennent le prénom : elles ne peuvent pas être préparées. */
export class NameLinesService {
  // ponytail: cache en mémoire, une seule instance ; sert surtout à ménager le quota gratuit.
  private readonly cache = new Map<string, NameLinesReply['lines'][number]>();

  constructor(
    private readonly series: Pick<SeriesService, 'season'>,
    private readonly tts: TtsProvider,
    private readonly firstName: (userId: string) => Promise<string>,
    private readonly episodes: ReadonlyMap<string, Episode>,
  ) {}

  /** `null` : épisode inconnu. `'locked'` : pas encore ouvert. Une voix en panne donne moins de lignes. */
  async lines(userId: string, episodeId: string): Promise<NameLinesReply | 'locked' | null> {
    const episode = this.episodes.get(episodeId);
    if (!episode) return null;
    const { episodes } = await this.series.season(userId);
    if (episodes.find((e) => e.id === episodeId)?.status === 'locked') return 'locked';

    const name = await this.firstName(userId);
    const lines: NameLinesReply['lines'] = [];
    for (const { speaker, en } of episode.lines) {
      const voice = VOICES[speaker];
      if (!voice || !en.includes('[prénom]')) continue;
      const text = en.replaceAll('[prénom]', name);
      const key = `${voice}|${text}`;
      let line = this.cache.get(key);
      if (!line) {
        try {
          const { audio, mimeType } = await this.tts.synthesize({ text, voice });
          // La voix factice rend du texte, pas du son : on laisse la voix du téléphone.
          if (mimeType !== 'audio/wav') continue;
          line = { text, audio: Buffer.from(audio).toString('base64'), mimeType };
        } catch (error) {
          log.warn(`voix indisponible : ${error instanceof Error ? error.message : 'erreur'}`);
          continue;
        }
        if (this.cache.size >= 200) this.cache.clear();
        this.cache.set(key, line);
      }
      lines.push(line);
    }
    return { lines };
  }
}
