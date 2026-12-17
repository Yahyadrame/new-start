import { describe, expect, it } from 'vitest';
import { AdminSettingsService } from './admin-settings.js';

const limits = {
  messagesPerDay: 60,
  voiceEnabled: true,
  voicePerDay: 30,
  photosPerDay: 10,
  transcriptionsPerDay: 100,
};

describe('AdminSettingsService', () => {
  it('rend les limites telles quelles', () => {
    expect(new AdminSettingsService({ admins: async () => [] }, limits).getLimits()).toBe(limits);
  });

  it('masque le contact et dit si la double authentification est active', async () => {
    const service = new AdminSettingsService(
      {
        admins: async () => [
          {
            id: 'a',
            firstName: 'Awa',
            identities: [
              { provider: 'google', subject: 'g1' },
              { provider: 'email', subject: 'awa@mail.com' },
            ],
            adminTotp: { confirmedAt: new Date() },
          },
          { id: 'b', firstName: 'Bo', identities: [], adminTotp: { confirmedAt: null } },
        ],
      },
      limits,
    );
    expect(await service.admins()).toEqual([
      { id: 'a', firstName: 'Awa', contact: 'a•••@mail.com', twoFactorEnabled: true },
      { id: 'b', firstName: 'Bo', contact: null, twoFactorEnabled: false },
    ]);
  });
});
