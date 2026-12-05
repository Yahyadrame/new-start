import { HttpException, Logger } from '@nestjs/common';
import {
  askAgent,
  BlockedReplyError,
  buildSceneSystem,
  checkAgentReply,
  detectDistress,
  DISTRESS_REPLY_FR,
  isTransient,
  type LlmProvider,
  SCENE_PROMPT_VERSION,
  withRetry,
} from '@newstart/ai';
import { type Episode, SCENE_TURNS, type SceneReply, type SceneRequest } from '@newstart/shared';
import type { SeriesService } from './series.js';

/** Réponses de scène par personne et par jour (UTC). */
export const SCENE_REPLIES_PER_DAY = 40;

export type SceneProfile = (userId: string) => Promise<{ firstName: string; level: string }>;

const log = new Logger('Scene');

export class SceneService {
  // ponytail: compteur en mémoire, une seule instance de l'API ; Redis au-delà.
  private day = '';
  private readonly used = new Map<string, number>();

  constructor(
    private readonly series: Pick<SeriesService, 'season'>,
    private readonly llm: LlmProvider,
    private readonly profile: SceneProfile,
    private readonly episodes: ReadonlyMap<string, Episode>,
    private readonly now: () => Date = () => new Date(),
    private readonly sleep?: (ms: number) => Promise<void>,
  ) {}

  /** `null` : épisode inconnu. `'locked'` : pas encore ouvert pour cette personne. */
  async reply(
    userId: string,
    episodeId: string,
    { step, turns }: SceneRequest,
  ): Promise<SceneReply | 'locked' | null> {
    const episode = this.episodes.get(episodeId);
    if (!episode) return null;
    const { episodes } = await this.series.season(userId);
    if (episodes.find((e) => e.id === episodeId)?.status === 'locked') return 'locked';

    const { aiRoles } = step === 'act' ? episode.roleplay : episode.variant;
    const answered = turns.length / 2;
    const speaker = aiRoles[answered % aiRoles.length] as SceneReply['speaker'];
    if (detectDistress(turns.at(-1)?.text ?? '')) {
      return { speaker, reply: DISTRESS_REPLY_FR, fix: null, support: true };
    }
    this.count(userId);

    const system = buildSceneSystem({
      ...(await this.profile(userId)),
      role: speaker,
      others: aiRoles.filter((role) => role !== speaker),
      situation: step === 'act' ? episode.roleplay.goal : episode.variant.prompt,
      last: answered === SCENE_TURNS[step],
    });
    const messages = turns.map(({ role, text }) => ({
      role: role === 'user' ? ('user' as const) : ('assistant' as const),
      content: text,
    }));
    try {
      return await withRetry(
        async () => {
          const { reply, fix } = await askAgent(this.llm, { system, messages });
          const blocked = checkAgentReply(reply);
          if (blocked) throw new BlockedReplyError(blocked);
          return { speaker, reply, fix };
        },
        {
          retries: 1,
          retryOn: (error) => isTransient(error) || error instanceof BlockedReplyError,
          ...(this.sleep && { sleep: this.sleep }),
        },
      );
    } catch (error) {
      // Le nom de l'erreur seul : son message pourrait reprendre le texte de la scène.
      log.warn(`Pas de réplique (${SCENE_PROMPT_VERSION}) : ${(error as Error).name}`);
      throw new HttpException(
        { code: 'AI_UNAVAILABLE', message: 'Le personnage ne répond pas. Réessaie.' },
        503,
      );
    }
  }

  private count(userId: string) {
    const today = this.now().toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.used.clear();
    }
    const used = this.used.get(userId) ?? 0;
    if (used >= SCENE_REPLIES_PER_DAY) {
      throw new HttpException(
        { code: 'SCENE_DAILY_LIMIT', message: 'Limite de scènes atteinte pour aujourd’hui.' },
        429,
      );
    }
    this.used.set(userId, used + 1);
  }
}
