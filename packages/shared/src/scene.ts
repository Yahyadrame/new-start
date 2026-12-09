import { z } from 'zod';
import type { SceneRole } from './episodes.js';

/** Nombre de réponses de la personne dans chaque étape (NS-403). */
export const SCENE_TURNS = { act: 4, free: 3 } as const;
export const SCENE_REPLY_MAX = 300;

const Turn = z.discriminatedUnion('role', [
  z.object({ role: z.literal('ai'), text: z.string().trim().min(1).max(600) }),
  z.object({ role: z.literal('user'), text: z.string().trim().min(1).max(SCENE_REPLY_MAX) }),
]);

/** Corps de `POST /episodes/:id/scene` : toute la scène, rien n'est gardé côté serveur. */
export const SceneRequest = z
  .object({
    step: z.enum(['act', 'free']),
    turns: z.array(Turn).min(2).max(8),
  })
  .refine(
    ({ step, turns }) =>
      turns.length % 2 === 0 &&
      turns.length / 2 <= SCENE_TURNS[step] &&
      turns.every((turn, i) => turn.role === (i % 2 ? 'user' : 'ai')),
    { message: 'Les tours ne suivent pas la scène.', path: ['turns'] },
  );
export type SceneRequest = z.infer<typeof SceneRequest>;

export interface SceneReply {
  speaker: SceneRole;
  reply: string;
  fix: { better: string; why: string } | null;
  /** Réponse de soutien : la scène s'arrête. */
  support?: true;
}

/** Corps de `POST /episodes/:id/translate` : une phrase de la scène, vers le français ou l'anglais. */
export const SceneTranslateRequest = z.object({
  text: z.string().trim().min(1).max(600),
  to: z.enum(['fr', 'en']),
});
export type SceneTranslateRequest = z.infer<typeof SceneTranslateRequest>;
