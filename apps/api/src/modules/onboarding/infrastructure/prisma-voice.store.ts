import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { ConsentKind, VoiceStore } from '../application/voice.js';

const COLUMN = { voice: 'voiceConsentAt', photo: 'photoConsentAt' } as const;

@Injectable()
export class PrismaVoiceStore implements VoiceStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async hasConsent(userId: string, kind: ConsentKind = 'voice') {
    const column = COLUMN[kind];
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { [column]: true },
    });
    return user?.[column] != null;
  }

  async birthYear(userId: string) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { birthYear: true },
    });
    return user?.birthYear;
  }

  async setConsent(userId: string, accepted: boolean, kind: ConsentKind = 'voice') {
    const column = COLUMN[kind];
    // On garde la date du premier accord ; retirer le consentement efface la date.
    await this.db.user.updateMany({
      where: { id: userId, [column]: accepted ? null : { not: null } },
      data: { [column]: accepted ? new Date() : null },
    });
  }
}
