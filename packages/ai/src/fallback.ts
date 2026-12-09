import { ProviderError } from './providers/http.js';
import { isTransientOrBadAudio, withRetry, type RetryOptions } from './retry.js';
import type {
  LlmProvider,
  LlmRequest,
  LlmResponse,
  SttProvider,
  SttRequest,
  SttResponse,
  TtsProvider,
  TtsRequest,
  TtsResponse,
  VisionProvider,
  VisionRequest,
  VisionResponse,
} from './types.js';

/**
 * Compte les appels payants du mois en cours. En mémoire : il repart de zéro au redémarrage.
 * ponytail: compteur par processus, à persister en base quand l'API tourne sur plusieurs instances.
 */
export class UsageCap {
  private used = 0;
  private month: string;

  constructor(
    readonly maxCallsPerMonth: number,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.month = this.monthKey();
  }

  private monthKey(): string {
    return this.now().toISOString().slice(0, 7);
  }

  /** Réserve un appel ; faux quand le plafond du mois est atteint. */
  take(): boolean {
    const key = this.monthKey();
    if (key !== this.month) {
      this.month = key;
      this.used = 0;
    }
    if (this.used >= this.maxCallsPerMonth) return false;
    this.used++;
    return true;
  }
}

export interface FallbackOptions {
  cap: UsageCap;
  retry?: RetryOptions;
  /**
   * Appelé à chaque repli ou échec du fournisseur ; ne reçoit jamais le contenu de la demande
   * ni celui de la réponse.
   */
  onFallback?: (reason: 'cap' | 'error', provider: string, failure?: Failure) => void;
}

export interface Failure {
  error: string;
  status?: number;
  attempts: number;
}

/** Seulement le type et le code HTTP : le message d'erreur peut citer la demande. */
function describeFailure(error: unknown, attempts: number): Failure {
  return {
    error: error instanceof Error ? error.name : typeof error,
    ...(error instanceof ProviderError && { status: error.status }),
    attempts,
  };
}

/** Quota épuisé chez le fournisseur : inutile d'insister, on passe au factice. */
function quotaExhausted(error: unknown): boolean {
  return error instanceof ProviderError && (error.status === 429 || error.status >= 500);
}

async function guarded<T>(
  name: string,
  o: FallbackOptions,
  primary: () => Promise<T>,
  fallback: () => Promise<T>,
): Promise<T> {
  if (!o.cap.take()) {
    o.onFallback?.('cap', name);
    return fallback();
  }
  let attempts = 0;
  try {
    return await withRetry(() => {
      attempts++;
      return primary();
    }, o.retry);
  } catch (error) {
    o.onFallback?.('error', name, describeFailure(error, attempts));
    if (!quotaExhausted(error)) throw error;
    return fallback();
  }
}

export function reliableLlm(
  primary: LlmProvider,
  fallback: LlmProvider,
  o: FallbackOptions,
): LlmProvider {
  return {
    name: primary.name,
    complete: (r: LlmRequest): Promise<LlmResponse> =>
      guarded(
        primary.name,
        o,
        () => primary.complete(r),
        () => fallback.complete(r),
      ),
  };
}

export function reliableStt(
  primary: SttProvider,
  fallback: SttProvider,
  o: FallbackOptions,
): SttProvider {
  return {
    name: primary.name,
    transcribe: (r: SttRequest): Promise<SttResponse> =>
      guarded(
        primary.name,
        o,
        () => primary.transcribe(r),
        () => fallback.transcribe(r),
      ),
  };
}

export function reliableTts(
  primary: TtsProvider,
  fallback: TtsProvider,
  o: FallbackOptions,
): TtsProvider {
  const retry = { retryOn: isTransientOrBadAudio, ...o.retry };
  return {
    name: primary.name,
    synthesize: (r: TtsRequest): Promise<TtsResponse> =>
      guarded(
        primary.name,
        { ...o, retry },
        () => primary.synthesize(r),
        () => fallback.synthesize(r),
      ),
  };
}

export function reliableVision(
  primary: VisionProvider,
  fallback: VisionProvider,
  o: FallbackOptions,
): VisionProvider {
  // Aucun second essai : l'envoi de la photo attend la réponse.
  const retry = { ...o.retry, retries: 0 };
  return {
    name: primary.name,
    describe: (r: VisionRequest): Promise<VisionResponse> =>
      guarded(
        primary.name,
        { ...o, retry },
        () => primary.describe(r),
        () => fallback.describe(r),
      ),
  };
}
