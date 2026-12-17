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
  /**
   * Appelé une fois par appel, avec son issue. Sert à compter l'usage : jamais de contenu,
   * jamais d'identifiant de personne, seulement le type, le fournisseur et des totaux.
   */
  onCall?: (event: CallEvent) => void;
}

export type AiKind = 'llm' | 'stt' | 'tts' | 'vision';

/** `ok` : le fournisseur a répondu ; `error` : il a échoué ; `fallback` : plafond atteint, le factice a répondu. */
export interface CallEvent {
  kind: AiKind;
  provider: string;
  outcome: 'ok' | 'error' | 'fallback';
  inputTokens?: number;
  outputTokens?: number;
}

type Tokens = { inputTokens: number; outputTokens: number } | undefined;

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
  kind: AiKind,
  name: string,
  o: FallbackOptions,
  primary: () => Promise<T>,
  fallback: () => Promise<T>,
  tokens?: (result: T) => Tokens,
): Promise<T> {
  if (!o.cap.take()) {
    o.onFallback?.('cap', name);
    o.onCall?.({ kind, provider: name, outcome: 'fallback' });
    return fallback();
  }
  let attempts = 0;
  try {
    const result = await withRetry(() => {
      attempts++;
      return primary();
    }, o.retry);
    o.onCall?.({ kind, provider: name, outcome: 'ok', ...tokens?.(result) });
    return result;
  } catch (error) {
    o.onFallback?.('error', name, describeFailure(error, attempts));
    o.onCall?.({ kind, provider: name, outcome: 'error' });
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
        'llm',
        primary.name,
        o,
        () => primary.complete(r),
        () => fallback.complete(r),
        (result) => result.usage,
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
        'stt',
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
        'tts',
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
        'vision',
        primary.name,
        { ...o, retry },
        () => primary.describe(r),
        () => fallback.describe(r),
      ),
  };
}
