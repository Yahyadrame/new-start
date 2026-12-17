import { z } from 'zod';

export const AI_KINDS = ['llm', 'stt', 'tts', 'vision'] as const;
export type AiKind = (typeof AI_KINDS)[number];

const price = z.number().min(0);

/**
 * Les tarifs, saisis dans la variable `AI_PRICES` : fournisseur (tel qu'il s'affiche dans la carte), puis type d'appel.
 * `inputPerMillion` et `outputPerMillion` : prix d'un million de tokens ; `perCall` : prix d'un appel réussi.
 */
export const aiPrices = z.record(
  z.string(),
  z.partialRecord(
    z.enum(AI_KINDS),
    z.object({
      inputPerMillion: price.optional(),
      outputPerMillion: price.optional(),
      perCall: price.optional(),
    }),
  ),
);
export type AiPrices = z.infer<typeof aiPrices>;

/** `?days=` de `GET /admin/ai-usage` : 30 jours par défaut. */
export const aiUsageQuery = z.object({ days: z.coerce.number().int().min(1).max(90).default(30) });

export type AdminAiUsageTotals = {
  /** Appels réussis. */
  calls: number;
  failures: number;
  /** Appels passés au fournisseur factice (plafond atteint). */
  fallbacks: number;
  inputTokens: number;
  outputTokens: number;
};

export type AdminAiUsageProvider = AdminAiUsageTotals & {
  kind: AiKind;
  provider: string;
  /** Coût estimé dans la devise des tarifs ; `null` sans tarif pour ce fournisseur. */
  cost: number | null;
};

export type AdminAiUsageDay = AdminAiUsageTotals & { day: string };

/** `GET /admin/ai-usage` : l'usage de l'IA sur la période, sans personne ni contenu. */
export type AdminAiUsage = {
  days: AdminAiUsageDay[];
  providers: AdminAiUsageProvider[];
  totals: AdminAiUsageTotals;
  /** Coût total des fournisseurs qui ont un tarif ; `null` quand aucun tarif n'est saisi. */
  cost: number | null;
  currency: string;
  /** Plafond d'appels du mois, ou `null` s'il n'est pas réglé. */
  monthlyCap: number | null;
};
