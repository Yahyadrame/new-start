import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { parseEnv } from '../config/env.js';
import { runCli } from './promote.js';

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: parseEnv(process.env).DATABASE_URL }),
});
try {
  process.exitCode = await runCli(process.argv.slice(2), db, console.log);
} finally {
  await db.$disconnect();
}
