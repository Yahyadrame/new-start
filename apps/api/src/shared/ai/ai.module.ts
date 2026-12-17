import { Global, Logger, Module } from '@nestjs/common';
import { createAiProviders, type AiProviders } from '@newstart/ai';
import { ENV, type Env } from '../../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiUsageRecorder } from './ai-usage.js';

export const AI = Symbol('AI');

const log = new Logger('Ai');

export type AiStatus = Record<keyof AiProviders, 'real' | 'fake'>;

export function aiStatus(ai: AiProviders): AiStatus {
  const status = (p: { name: string }) => (p.name === 'fake' ? 'fake' : 'real');
  return {
    llm: status(ai.llm),
    stt: status(ai.stt),
    tts: status(ai.tts),
    vision: status(ai.vision),
  };
}

/** Dit au démarrage quel adaptateur sert, sans clé ni valeur de variable. */
export function reportAi(ai: AiProviders, nodeEnv: string): void {
  const message = `Adaptateurs IA : llm=${ai.llm.name} stt=${ai.stt.name} tts=${ai.tts.name} vision=${ai.vision.name}`;
  // Staging et production tournent tous les deux avec NODE_ENV=production.
  if (nodeEnv === 'production' && Object.values(aiStatus(ai)).includes('fake')) log.warn(message);
  else log.log(message);
}

@Global()
@Module({
  providers: [
    {
      provide: AI,
      inject: [ENV, PrismaService],
      useFactory: (e: Env, db: PrismaService): AiProviders => {
        const usage = new AiUsageRecorder(db);
        const ai = createAiProviders(
          {
            LLM_PROVIDER: e.LLM_PROVIDER,
            STT_PROVIDER: e.STT_PROVIDER,
            TTS_PROVIDER: e.TTS_PROVIDER,
            VISION_PROVIDER: e.VISION_PROVIDER,
            GROQ_API_KEY: e.GROQ_API_KEY,
            GEMINI_API_KEY: e.GEMINI_API_KEY,
            AI_MAX_CALLS_PER_MONTH: e.AI_MAX_CALLS_PER_MONTH,
          },
          {
            onFallback: (reason, provider, failure) =>
              log.warn({ msg: 'Échec du fournisseur IA', reason, provider, ...failure }),
            onCall: (event) => usage.record(event),
          },
        );
        reportAi(ai, e.NODE_ENV);
        return ai;
      },
    },
  ],
  exports: [AI],
})
export class AiModule {}
