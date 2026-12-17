import type {
  AdminContentPage,
  AdminEpisodeItem,
  AdminExpressionItem,
  AdminWordItem,
} from '@newstart/shared';

export const ADMIN_CONTENT_STORE = Symbol('ADMIN_CONTENT_STORE');
export const ADMIN_EPISODES = Symbol('ADMIN_EPISODES');

export const CONTENT_PAGE = 30;

/** Le noyau d'anglais (mots, expressions) et les épisodes terminés : aucune donnée d'élève. */
export interface AdminContentStore {
  words(
    q: string,
    after: number | null,
    take: number,
  ): Promise<{ rows: AdminWordItem[]; total: number }>;
  expressions(
    q: string,
    after: number | null,
    take: number,
  ): Promise<{ rows: AdminExpressionItem[]; total: number }>;
  /** Nombre d'élèves qui ont terminé chaque épisode, par identifiant. */
  completions(): Promise<Record<string, number>>;
  users(): Promise<number>;
}

const page = <T extends { id: number }>(found: {
  rows: T[];
  total: number;
}): AdminContentPage<T> => {
  const items = found.rows.slice(0, CONTENT_PAGE);
  return {
    items,
    nextCursor: found.rows.length > CONTENT_PAGE ? (items.at(-1)?.id ?? null) : null,
    total: found.total,
  };
};

export class AdminContentService {
  constructor(
    private readonly store: AdminContentStore,
    private readonly episodeTitles: { id: string; title: string }[],
  ) {}

  async words(q: string, after: number | null) {
    return page(await this.store.words(q.trim(), after, CONTENT_PAGE + 1));
  }

  async expressions(q: string, after: number | null) {
    return page(await this.store.expressions(q.trim(), after, CONTENT_PAGE + 1));
  }

  async episodes(): Promise<AdminEpisodeItem[]> {
    const [done, users] = await Promise.all([this.store.completions(), this.store.users()]);
    return this.episodeTitles.map(({ id, title }) => {
      const completed = done[id] ?? 0;
      return { id, title, completed, rate: users ? completed / users : 0 };
    });
  }
}
