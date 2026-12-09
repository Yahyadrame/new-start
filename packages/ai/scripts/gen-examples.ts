/**
 * Génère les phrases d'exemple (NS-301) dans data/exemples.csv. Usage : pnpm --filter @newstart/ai examples
 * Lit GEMINI_API_KEY dans .env.ai.local. Reprend où il s'est arrêté (quota) : seuls les id absents sont faits.
 * Le porteur relit data/exemples.csv avant la fusion ; ce fichier est la source, la base le reçoit au seed.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  examplesPrompt,
  EXAMPLES_SYSTEM,
  parseExamples,
  type ExampleTarget,
} from '../src/examples.js';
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
const targets: ExampleTarget[] = rows('expressions.csv').map((line) => {
  const [id, text, meaningFr] = line
    .match(/("[^"]*"|[^,]*)(?:,|$)/g)
    ?.map((f) => f.replace(/,$/, '').replace(/^"|"$/g, '')) as [string, string, string]; // ligne vide impossible : filter(Boolean)
  return { id: Number(id), text, meaningFr };
});

const file = new URL('exemples.csv', dir);
const done = new Map<number, string>();
if (existsSync(file))
  for (const line of rows('exemples.csv')) {
    const at = line.indexOf(',');
    done.set(Number(line.slice(0, at)), line.slice(at + 1).replace(/^"|"$/g, ''));
  }
const save = () =>
  writeFileSync(
    file,
    `Rang,Phrase\n${[...done]
      .sort((a, b) => a[0] - b[0])
      .map(([id, s]) => `${id},"${s}"`)
      .join('\n')}\n`,
  );

const todo = targets.filter((t) => !done.has(t.id));
console.log(`${done.size} faites, ${todo.length} à faire`);
for (let i = 0; i < todo.length; i += 20) {
  const batch = todo.slice(i, i + 20);
  try {
    const { text } = await withRetry(
      () =>
        llm.complete({
          system: EXAMPLES_SYSTEM,
          messages: [{ role: 'user', content: examplesPrompt(batch) }],
          json: true,
          maxTokens: 2500,
        }),
      { retries: 4, delayMs: 10_000 },
    );
    for (const [id, s] of parseExamples(text, batch)) done.set(id, s);
  } catch (e) {
    console.log(`Arrêt (quota ou réseau) : ${(e as Error).message}`);
    break;
  }
  save();
  console.log(`${done.size}/${targets.length}`);
  await sleep(15_000);
}
save();
