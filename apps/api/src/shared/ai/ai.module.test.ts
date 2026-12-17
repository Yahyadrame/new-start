import { Global, Logger, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AiProviders } from '@newstart/ai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ENV } from '../../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AI, AiModule, aiStatus, reportAi } from './ai.module.js';

async function build(env: object) {
  @Global()
  @Module({
    providers: [
      { provide: ENV, useValue: env },
      { provide: PrismaService, useValue: { aiUsage: { upsert: vi.fn() } } },
    ],
    exports: [ENV, PrismaService],
  })
  class FakeConfig {}
  const module = await Test.createTestingModule({ imports: [FakeConfig, AiModule] }).compile();
  return module.get<AiProviders>(AI);
}

describe('AiModule', () => {
  it('sans fournisseur ni clé, donne des adaptateurs factices', async () => {
    const ai = await build({});
    expect([ai.llm.name, ai.stt.name, ai.tts.name, ai.vision.name]).toEqual([
      'fake',
      'fake',
      'fake',
      'fake',
    ]);
  });
  it('choisit Groq quand le fournisseur et la clé sont donnés', async () => {
    const ai = await build({ LLM_PROVIDER: 'groq', GROQ_API_KEY: 'k' });
    expect(ai.llm.name).not.toBe('fake');
  });
  it('transmet le réglage de lecture des photos', async () => {
    const ai = await build({ VISION_PROVIDER: 'groq', GROQ_API_KEY: 'k' });
    expect(ai.vision.name).toMatch(/^groq\//);
  });
});

describe('signalement des adaptateurs', () => {
  afterEach(() => vi.restoreAllMocks());
  const providers = (name: string) => {
    const p = { name };
    return { llm: p, stt: p, tts: p, vision: p } as unknown as AiProviders;
  };

  it('dit lesquels sont factices', () => {
    const ai = { ...providers('fake'), llm: { name: 'groq/x' } } as unknown as AiProviders;
    expect(aiStatus(ai)).toEqual({ llm: 'real', stt: 'fake', tts: 'fake', vision: 'fake' });
  });
  it('avertit pour un factice en production', () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    reportAi(providers('fake'), 'production');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('tts=fake'));
  });
  it('n’avertit pas avec de vrais fournisseurs, ni en développement', () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    reportAi(providers('groq/x'), 'production');
    reportAi(providers('fake'), 'development');
    expect(warn).not.toHaveBeenCalled();
  });
});
