import { Inject, Injectable } from '@nestjs/common';
import type { SurpriseInput } from '@newstart/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { SurprisesStore } from '../application/surprises.js';

const select = {
  id: true,
  expression: true,
  meaningFr: true,
  example: true,
  exampleFr: true,
} as const;

@Injectable()
export class PrismaSurprisesStore implements SurprisesStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  all() {
    // L'id (uuid v7) suit l'ordre de création ; il départage les 30 lignes de la migration.
    return this.db.surprise.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select });
  }

  create(input: SurpriseInput) {
    return this.db.surprise.create({ data: input, select });
  }

  async update(id: string, input: SurpriseInput) {
    const { count } = await this.db.surprise.updateMany({ where: { id }, data: input });
    return count > 0;
  }

  async remove(id: string) {
    const row = await this.db.surprise.findUnique({ where: { id }, select: { expression: true } });
    if (!row) return null;
    const { count } = await this.db.surprise.deleteMany({ where: { id } });
    return count > 0 ? row.expression : null;
  }
}
