import type {
  AdminAiUsage,
  AdminAiUsageDay,
  AdminAiUsageProvider,
  AdminAiUsageTotals,
  AiKind,
  AiPrices,
} from '@newstart/shared';

export const ADMIN_AI_USAGE_STORE = Symbol('ADMIN_AI_USAGE_STORE');
export const ADMIN_AI_USAGE_CONFIG = Symbol('ADMIN_AI_USAGE_CONFIG');

export type AiUsageRow = AdminAiUsageTotals & { day: Date; kind: AiKind; provider: string };

/** Les totaux de l'IA par jour : jamais de personne ni de contenu. */
export interface AdminAiUsageStore {
  /** Les lignes depuis `from` (jour UTC inclus). */
  since(from: Date): Promise<AiUsageRow[]>;
}

export type AdminAiUsageConfig = {
  prices: AiPrices;
  currency: string;
  monthlyCap: number | null;
};

const empty = (): AdminAiUsageTotals => ({
  calls: 0,
  failures: 0,
  fallbacks: 0,
  inputTokens: 0,
  outputTokens: 0,
});

const add = (to: AdminAiUsageTotals, row: AdminAiUsageTotals) => {
  to.calls += row.calls;
  to.failures += row.failures;
  to.fallbacks += row.fallbacks;
  to.inputTokens += row.inputTokens;
  to.outputTokens += row.outputTokens;
};

const DAY = 86_400_000;

export class AdminAiUsageService {
  constructor(
    private readonly store: AdminAiUsageStore,
    private readonly config: AdminAiUsageConfig,
  ) {}

  async usage(days: number, now = new Date()): Promise<AdminAiUsage> {
    const today = new Date(now.toISOString().slice(0, 10));
    const from = new Date(today.getTime() - (days - 1) * DAY);
    const rows = await this.store.since(from);

    const perDay = new Map<string, AdminAiUsageDay>();
    for (let i = 0; i < days; i++) {
      const day = new Date(from.getTime() + i * DAY).toISOString().slice(0, 10);
      perDay.set(day, { day, ...empty() });
    }
    const perProvider = new Map<string, AdminAiUsageProvider>();
    const totals = empty();
    for (const row of rows) {
      const day = perDay.get(row.day.toISOString().slice(0, 10));
      if (day) add(day, row);
      const key = `${row.kind}/${row.provider}`;
      const provider = perProvider.get(key) ?? {
        kind: row.kind,
        provider: row.provider,
        cost: null,
        ...empty(),
      };
      add(provider, row);
      perProvider.set(key, provider);
      add(totals, row);
    }

    const providers = [...perProvider.values()]
      .map((p) => ({ ...p, cost: this.cost(p) }))
      .sort((a, b) => b.calls + b.failures - (a.calls + a.failures));
    const priced = providers.filter((p) => p.cost !== null);
    return {
      days: [...perDay.values()],
      providers,
      totals,
      cost: priced.length ? priced.reduce((sum, p) => sum + (p.cost ?? 0), 0) : null,
      currency: this.config.currency,
      monthlyCap: this.config.monthlyCap,
    };
  }

  private cost(p: AdminAiUsageProvider): number | null {
    const price = this.config.prices[p.provider]?.[p.kind];
    if (!price) return null;
    return (
      (p.inputTokens / 1_000_000) * (price.inputPerMillion ?? 0) +
      (p.outputTokens / 1_000_000) * (price.outputPerMillion ?? 0) +
      p.calls * (price.perCall ?? 0)
    );
  }
}
