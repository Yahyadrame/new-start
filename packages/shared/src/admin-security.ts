import { z } from 'zod';

/** Le code à 6 chiffres de l'application d'authentification. */
export const twoFactorCode = z.object({ code: z.string().regex(/^\d{6}$/) });

/** `GET /admin/security` : l'état de la double authentification du compte connecté. */
export type TwoFactorStatus = { enabled: boolean; verified: boolean; required: boolean };

/** `POST /admin/security/setup` : à saisir dans l'application, puis à confirmer avec un code. */
export type TwoFactorSetup = { secret: string; otpauthUrl: string };
