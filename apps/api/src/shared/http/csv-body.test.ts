import type { NestExpressApplication } from '@nestjs/platform-express';
import { describe, expect, it, vi } from 'vitest';
import { CSV_LIMIT, useCsvBody } from './csv-body.js';

describe('useCsvBody', () => {
  it('lit les corps text/csv en texte, limités à 2 Mo', () => {
    const useBodyParser = vi.fn();
    useCsvBody({ useBodyParser } as unknown as NestExpressApplication);
    expect(useBodyParser).toHaveBeenCalledWith('text', { type: 'text/csv', limit: CSV_LIMIT });
    expect(CSV_LIMIT).toBe('2mb');
  });
});
