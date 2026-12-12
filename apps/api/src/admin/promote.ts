export type RoleDb = {
  authIdentity: { findFirst(args: object): Promise<{ userId: string } | null> };
  user: { update(args: object): Promise<unknown> };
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
