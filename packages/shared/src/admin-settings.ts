import { z } from 'zod';

/** Les limites d'usage telles que le serveur les applique (lecture seule). */
export type AdminLimits = {
  messagesPerDay: number;
  voiceEnabled: boolean;
  voicePerDay: number;
  photosPerDay: number;
  transcriptionsPerDay: number;
};

/** Un administrateur : contact masqué, jamais l'identifiant complet. */
export type AdminAdminItem = {
  id: string;
  firstName: string;
  contact: string | null;
  twoFactorEnabled: boolean;
};

/** `PUT /admin/settings/maintenance` : allume ou éteint la pause pour les élèves. */
export const adminMaintenanceBody = z.object({ enabled: z.boolean() });

export type AdminMaintenance = { enabled: boolean };
