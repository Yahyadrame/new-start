import type { VisionProvider } from '@newstart/ai';
import { describe, expect, it, vi } from 'vitest';
import { FakeMediaStore } from '../../shared/media/media-store.js';
import { MediaSend } from './application/media-send.js';
import { ConversationsModule } from './conversations.module.js';

describe('ConversationsModule', () => {
  it('branche la lecture des photos sur l’envoi', async () => {
    const providers = Reflect.getMetadata('providers', ConversationsModule) as {
      provide?: unknown;
      useFactory?: (...args: unknown[]) => MediaSend;
    }[];
    const factory = providers.find((p) => p.provide === MediaSend)?.useFactory;
    const vision: VisionProvider = {
      name: 'groq/vision',
      describe: vi.fn().mockResolvedValue({ description: 'A cat', inappropriate: false }),
    };
    const store = {
      check: vi.fn().mockResolvedValue({ ready: true }),
      hasPhotoConsent: vi.fn().mockResolvedValue(true),
      create: vi.fn().mockRejectedValue(new Error('assez')),
    };
    const send = factory?.(
      store,
      { vision },
      { active: 'b2', stores: { b2: new FakeMediaStore() } },
      { PHOTOS_PER_DAY: 10 },
      { schedule: vi.fn() },
    );
    const upload = {
      clientId: '0198f0a0-0000-4000-8000-000000000002',
      data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]),
    };
    await expect(send?.send('u1', '0198f0a0-0000-7000-8000-000000000001', upload)).rejects.toThrow(
      'assez',
    );
    expect(vision.describe).toHaveBeenCalled();
  });
});
