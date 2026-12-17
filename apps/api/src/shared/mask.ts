/** Cache l'essentiel d'un identifiant : un administrateur reconnaît un compte sans pouvoir le contacter. */
export function maskContact(provider: string, subject: string): string {
  if (provider === 'email') {
    const [name = '', domain = ''] = subject.split('@');
    return `${name.slice(0, 1)}•••@${domain}`;
  }
  if (provider === 'phone') return `${subject.slice(0, 4)}•••••${subject.slice(-2)}`;
  return 'Compte Google';
}

/** L'identifiant le plus parlant d'abord : e-mail, puis numéro, puis Google. */
export const CONTACT_ORDER = ['email', 'phone', 'google'] as const;
