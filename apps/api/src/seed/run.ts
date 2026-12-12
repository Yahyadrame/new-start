import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { parseEnv } from '../config/env.js';
import { seedCatalogue } from './catalogue.js';
import { seedNoyau, toExpressions, toWords } from './noyau.js';
import {
  archiveSeedItems,
  commonWordHashes,
  readStatusFiles,
  saveStatusItems,
  seedStatusItems,
} from './statuses.js';

const read = (name: string) =>
  readFileSync(new URL(`../../../../data/${name}`, import.meta.url), 'utf8');
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: parseEnv(process.env).DATABASE_URL }),
});
try {
  const n = await seedNoyau(db, {
    mots: read('mots.csv'),
    expressions: read('expressions.csv'),
    exemples: read('exemples.csv'),
    accents: read('accents.csv'),
  });
  console.log(`Noyau chargé : ${n.words} mots, ${n.expressions} expressions`);
  const c = await seedCatalogue(db, read('catalogue.json'));
  console.log(`Catalogue chargé : ${c.topics} thèmes, ${c.agents} contacts`);
  const words = toWords(read('mots.csv'), read('accents.csv'));
  const statuses = seedStatusItems(
    words,
    toExpressions(read('expressions.csv'), read('exemples.csv')),
  );
  const files = readStatusFiles(
    fileURLToPath(new URL('../../../../data/statuts', import.meta.url)),
  );
  const added =
    (await saveStatusItems(db, statuses, 'seed')) + (await saveStatusItems(db, files, 'csv'));
  const archived = await archiveSeedItems(db, commonWordHashes(words));
  console.log(`Statuts : ${added} nouveaux contenus, ${archived} mots courants archivés`);
} finally {
  await db.$disconnect();
}
