import { describe, expect, it, vi } from 'vitest';
import { AdminStatsService, type AdminStatsStore } from './admin-stats.js';

const now = new Date('2026-12-16T15:00:00Z');
const day = (d: string) => new Date(`${d}T00:00:00Z`);

function store(): AdminStatsStore {
  return {
    totalUsers: vi.fn().mockResolvedValue(12),
    activeSince: vi.fn(async (from: Date) => from.getUTCDate()),
    signups: vi
      .fn()
      .mockResolvedValue([new Date('2026-12-16T01:00:00Z'), new Date('2026-12-16T23:00:00Z')]),
    activity: vi.fn().mockResolvedValue([{ day: day('2026-12-15'), active: 3, messages: 20 }]),
    episodes: vi.fn().mockResolvedValue([{ day: day('2026-12-14'), count: 2 }]),
  };
}

describe('AdminStatsService', () => {
  it('compte les inscrits et les actifs sur 1, 7 et 30 jours, aujourd’hui compris', async () => {
    // Le faux dépôt renvoie le quantième du premier jour demandé : 16, 10 et 17 novembre.
    expect(await new AdminStatsService(store()).overview(now)).toEqual({
      users: 12,
      activeDay: 16,
      activeWeek: 10,
      activeMonth: 17,
    });
  });

  it('rend un jour par date, du plus ancien à aujourd’hui, avec des zéros', async () => {
    const s = store();
    expect(await new AdminStatsService(s).daily(3, now)).toEqual([
      { day: '2026-12-14', signups: 0, active: 0, messages: 0, episodes: 2 },
      { day: '2026-12-15', signups: 0, active: 3, messages: 20, episodes: 0 },
      { day: '2026-12-16', signups: 2, active: 0, messages: 0, episodes: 0 },
    ]);
    expect(s.signups).toHaveBeenCalledWith(day('2026-12-14'));
  });
});
