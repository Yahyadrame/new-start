import { HttpException } from '@nestjs/common';
import type { StatusListItem } from '@newstart/shared';
import { isAdult } from '../../../shared/age.js';

export const STATUSES_STORE = Symbol('STATUSES_STORE');

export type StatusAgent = { id: string; slug: string; topicSlug: string | null };
/** Où piocher : d'abord les entrées du contact, puis celles de son thème, puis les générales. */
export type StatusTier = 'agent' | 'topic' | 'general';
const TIERS: readonly StatusTier[] = ['agent', 'topic', 'general'];

export interface StatusesStore {
  profile(userId: string): Promise<{ level: string; birthYear: number | null } | null>;
  /** Les contacts actifs de la personne ; ceux des thèmes réservés aux majeurs seulement si `adult`. */
  agents(userId: string, adult: boolean): Promise<StatusAgent[]>;
  /** Les contacts qui ont déjà publié ce jour-là à ce niveau. */
  postedAgentIds(day: Date, level: string): Promise<Set<string>>;
  /** Combien d'entrées validées ce contact n'a pas encore publiées à ce niveau, dans ce tiroir. */
  countFresh(agent: StatusAgent, level: string, tier: StatusTier): Promise<number>;
  freshAt(
    agent: StatusAgent,
    level: string,
    tier: StatusTier,
    offset: number,
  ): Promise<string | null>;
  /** Quand tout est passé : l'entrée publiée il y a le plus longtemps. */
  oldestPublished(agentId: string, level: string): Promise<string | null>;
  /** Sans effet si un autre appel a publié entre-temps (unique contact, jour, niveau). */
  createPost(agentId: string, day: Date, level: string, itemId: string): Promise<void>;
  list(userId: string, day: Date, level: string, adult: boolean): Promise<StatusListItem[]>;
  /** Faux si le statut n'existe pas. */
  markViewed(userId: string, postId: string): Promise<boolean>;
}

/** Minuit UTC : le jour d'un statut est compté en UTC pour tout le monde. */
export const utcDay = (now: Date) =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

export class StatusesService {
  constructor(
    private readonly store: StatusesStore,
    private readonly random: () => number = Math.random,
  ) {}

  /** Publie à la lecture les statuts du jour qui manquent, puis rend la liste (non vus d'abord). */
  async list(userId: string, now = new Date()): Promise<StatusListItem[]> {
    const profile = await this.store.profile(userId);
    if (!profile) return [];
    const day = utcDay(now);
    const adult = isAdult(profile.birthYear, now.getUTCFullYear());
    const [agents, posted] = await Promise.all([
      this.store.agents(userId, adult),
      this.store.postedAgentIds(day, profile.level),
    ]);
    for (const agent of agents.filter((a) => !posted.has(a.id))) {
      const itemId = await this.pick(agent, profile.level);
      if (itemId) await this.store.createPost(agent.id, day, profile.level, itemId);
    }
    const items = await this.store.list(userId, day, profile.level, adult);
    return items.sort((a, b) => Number(a.viewed) - Number(b.viewed));
  }

  async markViewed(userId: string, postId: string): Promise<void> {
    if (!(await this.store.markViewed(userId, postId))) {
      throw new HttpException({ code: 'NOT_FOUND', message: 'Ce statut est introuvable.' }, 404);
    }
  }

  private async pick(agent: StatusAgent, level: string): Promise<string | null> {
    for (const tier of TIERS) {
      if (tier === 'topic' && !agent.topicSlug) continue;
      const count = await this.store.countFresh(agent, level, tier);
      if (count > 0) {
        return this.store.freshAt(agent, level, tier, Math.floor(this.random() * count));
      }
    }
    return this.store.oldestPublished(agent.id, level);
  }
}
