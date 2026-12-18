import { z } from 'zod';

const Speaker = z.enum(['toi', 'jade', 'sam', 'leo', 'carter']);

/** Les personnages que l'IA peut jouer ; `agent` : l'accueil de l'université (épisode 6). */
export const SceneRole = z.enum(['jade', 'sam', 'leo', 'carter', 'agent']);
export type SceneRole = z.infer<typeof SceneRole>;

/** Un épisode de la série (`content/series/s1/eNN.json`, format de `docs/03`). */
export const Episode = z.object({
  id: z.string().regex(/^s\d+e\d{2}$/),
  title: z.string().min(1),
  summary: z.string().min(1),
  sceneType: z.string().min(1),
  lines: z
    .array(
      z.object({
        speaker: Speaker,
        en: z.string().min(1),
        fr: z.string().min(1),
        /** La vidéo s'arrête après cette réplique pour que l'élève la redise (NS-807). */
        practice: z.boolean().optional(),
      }),
    )
    .min(1),
  expressions: z
    .array(z.object({ en: z.string().min(1), fr: z.string().min(1), tip: z.string().min(1) }))
    .min(1),
  roleplay: z.object({
    userRole: z.literal('toi'),
    aiRoles: z.array(SceneRole).min(1),
    goal: z.string(),
    opening: z.string().min(1),
  }),
  variant: z.object({
    prompt: z.string().min(1),
    aiRoles: z.array(SceneRole).min(1),
    opening: z.string().min(1),
  }),
  teaser: z.string().min(1),
});
export type Episode = z.infer<typeof Episode>;
