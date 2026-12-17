export type RoleDb = {
  authIdentity: { findFirst(args: object): Promise<{ userId: string } | null> };
  user: { update(args: object): Promise<unknown> };
  adminTotp: { deleteMany(args: object): Promise<unknown> };
};

/** Un e-mail se compare en minuscules ; un numéro ou un identifiant Google tel quel. */
export const normalizeSubject = (subject: string): string =>
  subject.includes('@') ? subject.trim().toLowerCase() : subject.trim();

/** Donne le rôle au compte qui a cet e-mail, ce numéro ou cet identifiant Google. Faux si aucun compte. */
export async function setRole(
  db: RoleDb,
  subject: string,
  role: 'ADMIN' | 'USER',
): Promise<boolean> {
  const identity = await db.authIdentity.findFirst({
    where: { subject: normalizeSubject(subject) },
    select: { userId: true },
  });
  if (!identity) return false;
  await db.user.update({ where: { id: identity.userId }, data: { role } });
  return true;
}

/** Retire la double authentification d'un compte (téléphone perdu). Faux si aucun compte. */
export async function resetTwoFactor(db: RoleDb, subject: string): Promise<boolean> {
  const identity = await db.authIdentity.findFirst({
    where: { subject: normalizeSubject(subject) },
    select: { userId: true },
  });
  if (!identity) return false;
  await db.adminTotp.deleteMany({ where: { userId: identity.userId } });
  return true;
}

const USAGE = 'Usage : admin:role <e-mail ou numéro> [admin|user|reset-2fa]';

/** La commande `admin:role`. Rend le code de sortie : 0 si le rôle est donné, 1 sinon. */
export async function runCli(
  argv: string[],
  db: RoleDb,
  log: (message: string) => void,
): Promise<number> {
  const [subject, role = 'admin'] = argv;
  if (!subject || !['admin', 'user', 'reset-2fa'].includes(role)) {
    log(USAGE);
    return 1;
  }
  if (role === 'reset-2fa') {
    const reset = await resetTwoFactor(db, subject);
    log(
      reset
        ? 'Double authentification retirée pour ce compte.'
        : 'Aucun compte avec cet identifiant.',
    );
    return reset ? 0 : 1;
  }
  const done = await setRole(db, subject, role === 'admin' ? 'ADMIN' : 'USER');
  log(done ? `Rôle ${role} donné à ce compte.` : 'Aucun compte avec cet identifiant.');
  return done ? 0 : 1;
}
