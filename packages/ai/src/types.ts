/** Interfaces des briques IA (docs/09-ia-agents.md). Chaque fournisseur en implémente une. */

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmRequest {
  system: string;
  messages: LlmMessage[];
  /** Demande une sortie JSON seule, à valider ensuite avec Zod. */
  json?: boolean;
  /** Plafond de la réponse en tokens (400 par défaut : une réplique de chat). */
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface LlmResponse {
  text: string;
  usage?: { inputTokens: number; outputTokens: number };
  /** Vrai pour une réponse de l'adaptateur factice : à ne jamais montrer comme un vrai résultat. */
  fake?: true;
}

export interface LlmProvider {
  readonly name: string;
  complete(request: LlmRequest): Promise<LlmResponse>;
}

export interface SttRequest {
  audio: Uint8Array;
  /** Type MIME de l'audio, par exemple `audio/webm`. */
  mimeType: string;
  /** Code de langue ISO 639-1, `en` par défaut. */
  language?: string;
  signal?: AbortSignal;
}

export interface SttWord {
  word: string;
  /** Secondes depuis le début de l'audio. */
  start: number;
  end: number;
}

export interface SttResponse {
  text: string;
  words?: SttWord[];
  /** Durée de l'audio en secondes. */
  duration?: number;
  /** Vrai quand la réponse vient de l'adaptateur factice : ce ne sont pas les paroles entendues. */
  fake?: true;
}

export interface SttProvider {
  readonly name: string;
  transcribe(request: SttRequest): Promise<SttResponse>;
}

export interface TtsRequest {
  text: string;
  /** Nom de voix propre au fournisseur ; il reste stable pour un même personnage. */
  voice?: string;
  signal?: AbortSignal;
}

export interface TtsResponse {
  audio: Uint8Array;
  mimeType: string;
}

export interface TtsProvider {
  readonly name: string;
  synthesize(request: TtsRequest): Promise<TtsResponse>;
}

export interface VisionRequest {
  image: Uint8Array;
  /** Type MIME de l'image, par exemple `image/jpeg`. */
  mimeType: string;
  signal?: AbortSignal;
}

export interface VisionResponse {
  /** En anglais ; vide quand l'image est refusée ou n'a pas été lue. */
  description: string;
  inappropriate: boolean;
  /** Vrai quand la réponse vient de l'adaptateur factice : l'image n'a pas été regardée. */
  fake?: true;
}

export interface VisionProvider {
  readonly name: string;
  describe(request: VisionRequest): Promise<VisionResponse>;
}
