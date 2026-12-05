/**
 * Enregistre les voix de la série (NS-403). Usage : pnpm --filter @newstart/ai audio [s1e01 …]
 * Lit GEMINI_API_KEY dans .env.ai.local (jamais affichée) et demande ffmpeg
 * (/usr/bin/ffmpeg, sinon FFMPEG_PATH).
 * Quota atteint : relancer le lendemain, seuls les fichiers manquants sont faits.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { GeminiTts } from '../src/providers/gemini.js';
import { episodeClips, generateClips, type Clip } from '../src/series-audio.js';

// Jade et « toi » : les voix validées à l'essai, sans consigne.
const VOICES: Record<string, { voice: string; style?: string }> = {
  jade: { voice: 'Kore' },
  toi: { voice: 'Puck' },
  sam: { voice: 'Charon', style: 'Say warmly, with a British accent' },
  leo: { voice: 'Fenrir', style: 'Say confidently, with an American accent' },
  carter: { voice: 'Aoede', style: 'Say calmly, in a composed tone' },
};

const root = new URL('../../../', import.meta.url);
const content = new URL('content/series/s1/', root);
const manifestFile = new URL('apps/web/src/features/series/audio-manifest.json', root);
const audioDir = new URL('apps/web/public/audio/', root);

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error('GEMINI_API_KEY est requise');
const tts = new GeminiTts({ apiKey, timeoutMs: 120_000 });
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as Record<string, string>;

const wanted = process.argv.slice(2);
const clips = readdirSync(content)
  .sort((a, b) => a.localeCompare(b))
  .flatMap((name) => episodeClips(JSON.parse(readFileSync(new URL(name, content), 'utf8'))))
  .filter((c) => !wanted.length || wanted.some((id) => c.file.startsWith(`${id}/`)));

// Chemin complet : on n'exécute pas le premier « ffmpeg » trouvé dans le PATH.
const ffmpeg = process.env.FFMPEG_PATH ?? '/usr/bin/ffmpeg';

const save = () => writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);

async function make({ text, speaker, file }: Clip) {
  const { voice, style } = VOICES[speaker] ?? { voice: 'Kore' };
  const { audio } = await tts.synthesize({ text: style ? `${style}: ${text}` : text, voice });
  const target = fileURLToPath(new URL(file, audioDir));
  mkdirSync(dirname(target), { recursive: true });
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', '-', '-ac', '1', '-b:a', '64k', target], {
    input: audio,
  });
  console.log(file, speaker, text);
  await sleep(21_000); // 3 demandes par minute au plus
}

// Ctrl+C pendant une pause : ne pas perdre ce qui a déjà consommé du quota.
process.once('SIGINT', () => {
  save();
  process.exit(130);
});

try {
  const state = await generateClips(clips, manifest, make);
  const left = clips.filter((c) => !manifest[c.text]).length;
  console.log(state === 'quota' ? `Quota atteint : ${left} fichiers restants` : 'Terminé');
} finally {
  save();
}
