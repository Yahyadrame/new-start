/**
 * Heures des mots et pistes de bouche des voix enregistrées (NS-805). Lancé après gen-audio.ts.
 * Lit GROQ_API_KEY dans .env.ai.local (jamais affichée). Seuls les fichiers incomplets sont faits.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { dictionary } from 'cmu-pronouncing-dictionary';
import { mouthTrack } from '../src/mouth-track.js';
import { GroqStt } from '../src/providers/groq.js';
import { ProviderError } from '../src/providers/http.js';
import { wordSpans, wordStarts } from '../src/word-times.js';

const root = new URL('../../../', import.meta.url);
const series = new URL('apps/web/src/features/series/', root);
const timesFile = new URL('audio-words.json', series);
const mouthsFile = new URL('audio-mouths.json', series);
const manifest = JSON.parse(readFileSync(new URL('audio-manifest.json', series), 'utf8')) as Record<
  string,
  string
>;
const times = JSON.parse(readFileSync(timesFile, 'utf8')) as Record<string, number[]>;

const mouths = JSON.parse(readFileSync(mouthsFile, 'utf8')) as Record<string, string>;

const apiKey = process.env.GROQ_API_KEY;
if (!apiKey) throw new Error('GROQ_API_KEY est requise');
const stt = new GroqStt({ apiKey, timeoutMs: 60_000 });

// Limite de débit atteinte : attendre une minute et réessayer.
async function transcribe(audio: Uint8Array) {
  for (let tries = 1; ; tries++) {
    try {
      return await stt.transcribe({ audio, mimeType: 'audio/mpeg' });
    } catch (error) {
      if (!(error instanceof ProviderError && error.status === 429) || tries > 5) throw error;
      await sleep(60_000);
    }
  }
}

for (const [text, file] of Object.entries(manifest)) {
  if (times[text] && mouths[text]) continue;
  const audio = readFileSync(new URL(`apps/web/public${file}`, root));
  const { words = [], duration = 0 } = await transcribe(audio);
  const spans = wordSpans(text, words);
  const starts = spans && wordStarts(spans, duration);
  if (!starts) continue;
  times[text] = starts;
  mouths[text] = mouthTrack(text, spans, dictionary);
  // Écrit à chaque fichier : un arrêt ne fait rien perdre.
  writeFileSync(timesFile, `${JSON.stringify(times)}\n`);
  writeFileSync(mouthsFile, `${JSON.stringify(mouths)}\n`);
  console.log(file, text);
  await sleep(3_100); // 20 demandes par minute au plus
}
