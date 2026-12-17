import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AdminJournal } from './admin-journal.js';

const row = (id: string) => ({
  id,
  action: 'state',
  detail: 'd',
  target: null,
  createdAt: new Date('2026-12-17T10:00:00Z'),
  user: null,
});

const setup = (rows: object[] = []) => {
  const adminLog = { create: vi.fn(), findMany: vi.fn().mockResolvedValue(rows) };
  return { adminLog, journal: new AdminJournal({ adminLog } as unknown as PrismaService) };
};

describe('AdminJournal', () => {
  it('note l’action, sa cible si elle existe', async () => {
    const { adminLog, journal } = setup();
    await journal.record('a1', 'announcement', 'Annonce publiée', 'x1');
    await journal.record('a1', 'import', '2 lignes');
    expect(adminLog.create.mock.calls.map(([call]) => call.data.target)).toEqual(['x1', null]);
  });

  it('rend 30 lignes et le curseur de la suite', async () => {
    const { journal } = setup(Array.from({ length: 31 }, (_, i) => row(`l${i}`)));
    const page = await journal.page({});
    expect(page.items).toHaveLength(30);
    expect(page.nextCursor).toBe('l29');
    expect(page.items[0]).toMatchObject({ admin: null, createdAt: '2026-12-17T10:00:00.000Z' });
  });

  it('filtre par action et reprend après le curseur', async () => {
    const { adminLog, journal } = setup([row('l1')]);
    expect((await journal.page({ action: 'state', cursor: 'c1' })).nextCursor).toBeNull();
    expect(adminLog.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { action: 'state' },
      cursor: { id: 'c1' },
      skip: 1,
    });
  });
});
