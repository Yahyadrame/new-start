import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { parseEnv } from '../config/env.js';
import { setRole } from './promote.js';

// Usage : pnpm --filter @newstart/api admin:role <e-mail ou numéro> [admin|user]
const [subject, role = 'admin'] = process.argv.slice(2);
if (!subject || !['admin', 'user'].includes(role)) {
  console.error('Usage : admin:role <e-mail ou numéro> [admin|user]');
  process.exit(1);
}
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: parseEnv(process.env).DATABASE_URL }),
});
try {
  const done = await setRole(db, subject, role === 'admin' ? 'ADMIN' : 'USER');
  console.log(done ? `Rôle ${role} donné à ce compte.` : 'Aucun compte avec cet identifiant.');
  process.exitCode = done ? 0 : 1;
} finally {
  await db.$disconnect();
}
