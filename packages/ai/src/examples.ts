/** Phrases d'exemple des expressions (NS-301) : consigne au modèle et contrôle de sa réponse. */
import { z } from 'zod';

export interface ExampleTarget {
  id: number;
  text: string;
  meaningFr: string;
}

export const EXAMPLES_SYSTEM = `You write short example sentences for English learners (level A2-B1).
For each expression, write ONE natural sentence a native speaker could say, 5 to 14 words.
The sentence MUST contain the expression exactly as given (same words, same order; only the capital letter may change).
No quotation marks, no translation, no names of real people, nothing violent or sexual.
Answer with a JSON array only: [{"id": number, "sentence": string}].`;

export function examplesPrompt(targets: ExampleTarget[]): string {
  return targets.map((t) => `${t.id} | ${t.text} | ${t.meaningFr}`).join('\n');
}

/** Retire une clôture ```json … ``` éventuelle, sans expression régulière (évite le ReDoS). */
export function stripFence(raw: string): string {
  const text = raw.trim();
  if (!text.startsWith('```')) return text;
  const body = text.slice(text.indexOf('\n') + 1);
  return (body.endsWith('```') ? body.slice(0, -3) : body).trim();
}

const reply = z.array(z.object({ id: z.number(), sentence: z.string() }));

/** Garde seulement les phrases qui contiennent l'expression ; le reste est à refaire. */
export function parseExamples(raw: string, targets: ExampleTarget[]): Map<number, string> {
  const byId = new Map(targets.map((t) => [t.id, t.text.toLowerCase()]));
  const out = new Map<number, string>();
  let json: unknown;
  try {
    json = JSON.parse(stripFence(raw));
  } catch {
    return out;
  }
  const parsed = reply.safeParse(json);
  if (!parsed.success) return out;
  for (const { id, sentence } of parsed.data) {
    const expr = byId.get(id);
    const s = sentence.trim();
    const words = s.split(/\s+/).length;
    if (expr && words >= 4 && words <= 20 && !/["\n]/.test(s) && s.toLowerCase().includes(expr))
      out.set(id, s);
  }
  return out;
}
