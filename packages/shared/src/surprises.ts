import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);

/** L'expression du jour, écrite par l'équipe dans la console (NS-809). */
export const surpriseInput = z.object({
  expression: text(80),
  meaningFr: text(160),
  example: text(200),
  exampleFr: text(200),
});

export type SurpriseInput = z.infer<typeof surpriseInput>;
export type SurpriseItem = SurpriseInput & { id: string };
