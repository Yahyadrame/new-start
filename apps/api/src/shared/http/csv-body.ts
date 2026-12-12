import type { NestExpressApplication } from '@nestjs/platform-express';

/** Les fichiers d'import de la banque de statuts arrivent en texte brut (`Content-Type: text/csv`), 2 Mo au plus. */
export const CSV_LIMIT = '2mb';
export const useCsvBody = (app: NestExpressApplication) =>
  app.useBodyParser('text', { type: 'text/csv', limit: CSV_LIMIT });
