/**
 * Génère l'accent tonique des mots (NS-312) dans data/accents.csv. Usage : pnpm --filter @newstart/ai stress
 * Lit GEMINI_API_KEY dans .env.ai.local. Reprend où il s'est arrêté : seuls les id absents sont faits.
 * Les monosyllabes sont notés avec une valeur vide (faits, rien à deviner). Le porteur relit un échantillon.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseStress, stressPrompt, STRESS_SYSTEM, type StressTarget } from '../src/stress.js';
import { GeminiLlm } from '../src/providers/gemini.js';
import { withRetry } from '../src/retry.js';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error('GEMINI_API_KEY est requise');
const llm = new GeminiLlm({
  apiKey,
  timeoutMs: 120_000,
  ...(process.env.EXAMPLES_MODEL ? { model: process.env.EXAMPLES_MODEL } : {}),
});

const dir = new URL('../../../data/', import.meta.url);
const rows = (name: string) =>
  readFileSync(new URL(name, dir), 'utf8').split(/\r?\n/).slice(1).filter(Boolean);
const targets: StressTarget[] = rows('mots.csv').map((line) => {
  const [id, text] = line.split(',') as [string, string]; // le mot n'a jamais de virgule
  return { id: Number(id), text };
});

const file = new URL('accents.csv', dir);
const done = new Map<number, string>();
if (existsSync(file))
  for (const line of rows('accents.csv')) {
    const at = line.indexOf(',');
    done.set(Number(line.slice(0, at)), line.slice(at + 1));
  }
const save = () =>
  writeFileSync(
    file,
    `Rang,Syllabes\n${[...done]
      .sort((a, b) => a[0] - b[0])
      .map(([id, s]) => `${id},${s}`)
      .join('\n')}\n`,
  );

const todo = targets.filter((t) => !done.has(t.id));
console.log(`${done.size} faits, ${todo.length} à faire`);
for (let i = 0; i < todo.length; i += 50) {
  const batch = todo.slice(i, i + 50);
  try {
    const { text } = await withRetry(
      () =>
        llm.complete({
          system: STRESS_SYSTEM,
          messages: [{ role: 'user', content: stressPrompt(batch) }],
          json: true,
          maxTokens: 4000,
        }),
      { retries: 4, delayMs: 10_000 },
    );
    for (const [id, s] of parseStress(text, batch)) done.set(id, s);
  } catch (e) {
    console.log(`Arrêt (quota ou réseau) : ${(e as Error).message}`);
    break;
  }
  save();
  console.log(`${done.size}/${targets.length}`);
  await sleep(8_000);
}
save();
