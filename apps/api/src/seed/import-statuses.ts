// Usage : pnpm --filter @newstart/api statuses:import chemin/du/fichier.csv
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { parseEnv } from '../config/env.js';
import { saveStatusItems, toStatusItems } from './statuses.js';

const file = process.argv[2];
if (!file) throw new Error('Indiquez le fichier CSV à importer.');
// Chemin relatif au dossier d'où la commande est lancée (pnpm le donne dans INIT_CWD).
const items = toStatusItems(readFileSync(resolve(process.env.INIT_CWD ?? '.', file), 'utf8'));
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: parseEnv(process.env).DATABASE_URL }),
});
try {
  const added = await saveStatusItems(db, items, 'csv');
  console.log(`Statuts : ${added} ajoutés, ${items.length - added} déjà présents`);
} finally {
  await db.$disconnect();
}
