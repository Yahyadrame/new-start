/** Briques communes aux scripts de génération (NS-301, NS-312) : clé Gemini, dossier data/, lecture des CSV. */
import { readFileSync } from 'node:fs';
import { GeminiLlm } from '../src/providers/gemini.js';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error('GEMINI_API_KEY est requise');
export const llm = new GeminiLlm({
  apiKey,
  timeoutMs: 120_000,
  ...(process.env.EXAMPLES_MODEL ? { model: process.env.EXAMPLES_MODEL } : {}),
});

export const dir = new URL('../../../data/', import.meta.url);
export const rows = (name: string) =>
  readFileSync(new URL(name, dir), 'utf8').split(/\r?\n/).slice(1).filter(Boolean);
