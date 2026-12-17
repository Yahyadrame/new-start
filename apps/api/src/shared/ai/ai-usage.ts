import { Logger } from '@nestjs/common';
import type { CallEvent } from '@newstart/ai';
import type { PrismaService } from '../prisma/prisma.service.js';

const log = new Logger('AiUsage');

/** Le jour UTC d'un appel, au format de la colonne `day`. */
const dayOf = (now: Date) => new Date(now.toISOString().slice(0, 10));

/**
 * Compte chaque appel d'IA dans `AiUsage` : un total par jour, type d'appel et fournisseur.
 * Rien d'autre n'est gardé : ni message, ni identifiant de personne.
 * Une erreur de comptage ne gêne jamais l'appel : elle est notée dans les journaux seulement.
 */
export class AiUsageRecorder {
  constructor(
    private readonly db: Pick<PrismaService, 'aiUsage'>,
    private readonly now: () => Date = () => new Date(),
  ) {}

  record(event: CallEvent): void {
    const inputTokens = event.inputTokens ?? 0;
    const outputTokens = event.outputTokens ?? 0;
    const add = {
      calls: event.outcome === 'ok' ? 1 : 0,
      failures: event.outcome === 'error' ? 1 : 0,
      fallbacks: event.outcome === 'fallback' ? 1 : 0,
      inputTokens,
      outputTokens,
    };
    const day = dayOf(this.now());
    void this.db.aiUsage
      .upsert({
        where: { day_kind_provider: { day, kind: event.kind, provider: event.provider } },
        create: { day, kind: event.kind, provider: event.provider, ...add },
        update: {
          calls: { increment: add.calls },
          failures: { increment: add.failures },
          fallbacks: { increment: add.fallbacks },
          inputTokens: { increment: inputTokens },
          outputTokens: { increment: outputTokens },
        },
      })
      .catch(() => log.warn("Le compte d'usage de l'IA n'a pas pu être écrit."));
  }
}
