/** Accent tonique des mots (NS-312) : consigne au modèle et contrôle de sa réponse. */
import { z } from 'zod';

export interface StressTarget {
  id: number;
  text: string;
}

export const STRESS_SYSTEM = `You mark the stressed syllable of English words (General American).
For each word, split it into written syllables joined by "-" and write the stressed syllable in UPPERCASE, the others in lowercase.
Joining the syllables without "-" must give back the exact word. Examples: "about" -> "a-BOUT", "comfortable" -> "COM-fort-a-ble", "tomorrow" -> "to-MOR-row".
Words with a single syllable: answer "" (empty string).
Answer with a JSON array only: [{"id": number, "syllables": string}].`;

export function stressPrompt(targets: StressTarget[]): string {
  return targets.map((t) => `${t.id} | ${t.text}`).join('\n');
}

/** Retire une clôture ```json … ``` éventuelle, sans expression régulière (évite le ReDoS). */
function stripFence(raw: string): string {
  const text = raw.trim();
  if (!text.startsWith('```')) return text;
  const body = text.slice(text.indexOf('\n') + 1);
  return (body.endsWith('```') ? body.slice(0, -3) : body).trim();
}

const reply = z.array(z.object({ id: z.number(), syllables: z.string() }));

/** Vrai si `value` est « syl-LA-ble » : au moins 2 syllabes, une seule en majuscules, et le mot se reforme. */
export function isValidStress(word: string, value: string): boolean {
  const parts = value.split('-');
  if (parts.length < 2 || parts.some((p) => p === '' || !/^[A-Za-z']+$/.test(p))) return false;
  if (parts.filter((p) => p === p.toUpperCase() && p !== p.toLowerCase()).length !== 1)
    return false;
  return parts.join('').toLowerCase() === word.toLowerCase();
}

/** Mot à une syllabe → '' (fait, sans accent à deviner) ; coupe incohérente → absent (à refaire). */
export function parseStress(raw: string, targets: StressTarget[]): Map<number, string> {
  const byId = new Map(targets.map((t) => [t.id, t.text]));
  const out = new Map<number, string>();
  let json: unknown;
  try {
    json = JSON.parse(stripFence(raw));
  } catch {
    return out;
  }
  const parsed = reply.safeParse(json);
  if (!parsed.success) return out;
  for (const { id, syllables } of parsed.data) {
    const word = byId.get(id);
    const s = syllables.trim();
    if (word && (s === '' || isValidStress(word, s))) out.set(id, s);
  }
  return out;
}
