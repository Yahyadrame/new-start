import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

/** Chiffre un secret avec une clé tirée de `key` (AES-256-GCM). Rend `iv.étiquette.texte` en base 64. */
export function seal(key: string, text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', derive(key), iv);
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64')).join('.');
}

/** Lève une erreur si la clé est mauvaise ou le texte modifié. */
export function open(key: string, sealed: string): string {
  const [iv, tag, body] = sealed.split('.').map((part) => Buffer.from(part, 'base64'));
  if (!iv || !tag || !body) throw new Error('secret illisible');
  const decipher = createDecipheriv('aes-256-gcm', derive(key), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}

const derive = (key: string) => Buffer.from(hkdfSync('sha256', key, 'new-start', 'admin-totp', 32));
