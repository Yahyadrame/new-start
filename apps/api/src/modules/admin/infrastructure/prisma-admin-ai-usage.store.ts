import { Inject, Injectable } from '@nestjs/common';
import { AI_KINDS, type AiKind } from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AdminAiUsageStore, AiUsageRow } from '../application/admin-ai-usage.js';

const isKind = (value: string): value is AiKind => (AI_KINDS as readonly string[]).includes(value);

@Injectable()
export class PrismaAdminAiUsageStore implements AdminAiUsageStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async since(from: Date): Promise<AiUsageRow[]> {
    const rows = await this.db.aiUsage.findMany({
      where: { day: { gte: from } },
      orderBy: { day: 'asc' },
      select: {
        day: true,
        kind: true,
        provider: true,
        calls: true,
        failures: true,
        fallbacks: true,
        inputTokens: true,
        outputTokens: true,
      },
    });
    return rows.flatMap(({ kind, ...row }) => (isKind(kind) ? [{ ...row, kind }] : []));
  }
}
