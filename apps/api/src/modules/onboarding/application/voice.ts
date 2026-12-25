import { isAdult } from '../../../shared/age.js';
import { HttpException } from '@nestjs/common';
import type { SttProvider } from '@newstart/ai';
import { DailyCounter } from '../../../shared/daily-counter.js';

export const VOICE_STORE = Symbol('VOICE_STORE');

/** Ce que la personne autorise : l'envoi de ses vocaux ou de ses photos à un service d'IA. */
export type ConsentKind = 'voice' | 'photo';

export interface VoiceStore {
  hasConsent(userId: string, kind?: ConsentKind): Promise<boolean>;
  setConsent(userId: string, accepted: boolean, kind?: ConsentKind): Promise<void>;
  birthYear(userId: string): Promise<number | null | undefined>;
}

const fail = (status: number, code: string, message: string) =>
  new HttpException({ code, message }, status);

/** Une réponse du test tient dans 1 Mo (environ 60 s), moins que la limite des vocaux envoyés. */
const MAX_ANSWER_BYTES = 1024 * 1024;

/** Consentements (vocaux, photos), et transcription d'une réponse du test. L'audio n'est jamais gardé. */
export class Voice {
  constructor(
    private readonly store: VoiceStore,
    private readonly stt: SttProvider,
    private readonly daily = new DailyCounter(100),
  ) {}

  async consent(userId: string, kind: ConsentKind = 'voice') {
    // La lecture des photos est réservée aux personnes majeures (NS-081).
    if (
      kind === 'photo' &&
      !isAdult(await this.store.birthYear(userId), new Date().getUTCFullYear())
    ) {
      return { accepted: false, allowed: false };
    }
    const accepted = await this.store.hasConsent(userId, kind);
    return kind === 'photo' ? { accepted, allowed: true } : { accepted };
  }

  setConsent(userId: string, accepted: boolean, kind: ConsentKind = 'voice') {
    return this.store.setConsent(userId, accepted, kind);
  }

  async transcribe(userId: string, audio: Uint8Array, mimeType: string) {
    if (!(await this.store.hasConsent(userId)))
      throw fail(403, 'VOICE_CONSENT_REQUIRED', "Accepte d'abord les enregistrements vocaux.");
    if (audio.byteLength === 0) throw fail(400, 'VALIDATION_FAILED', "Aucun son n'a été reçu.");
    if (audio.byteLength > MAX_ANSWER_BYTES)
      throw fail(413, 'VALIDATION_FAILED', 'Cet enregistrement est trop long.');
    // L'adaptateur factice renverrait un faux texte : mieux vaut proposer d'écrire.
    if (this.stt.name === 'fake') throw this.unavailable();
    if (!this.daily.take(userId))
      throw fail(429, 'USAGE_LIMIT', "Tu as bien parlé aujourd'hui. Écris, ou reviens demain.");
    try {
      const { text, fake } = await this.stt.transcribe({ audio, mimeType });
      // Repli factice en cours de route : plafond du mois atteint ou quota du fournisseur épuisé.
      if (fake) throw this.unavailable();
      return { text: text.trim() };
    } catch {
      throw this.unavailable();
    }
  }

  private unavailable() {
    return fail(
      503,
      'AI_UNAVAILABLE',
      "Je n'arrive pas à t'écouter pour l'instant. Écris ta réponse.",
    );
  }
}
