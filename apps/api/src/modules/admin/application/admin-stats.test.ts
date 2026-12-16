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
    activity: vi
      .fn()
      .mockResolvedValue([{ day: day('2026-12-15'), active: 3, messages: 20, games: 4 }]),
    episodes: vi.fn().mockResolvedValue([{ day: day('2026-12-14'), count: 2 }]),
    cohort: vi.fn().mockResolvedValue([]),
    breakdown: vi.fn().mockResolvedValue({
      levels: { A1: 4 },
      goals: { WORK: 4 },
      locales: { fr: 4 },
      birthYears: { '2008': 1, '2007': 2, '2000': 1, '1990': 3, '': 5 },
      episodes: { ep1: 2 },
    }),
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
      { day: '2026-12-14', signups: 0, active: 0, messages: 0, games: 0, episodes: 2 },
      { day: '2026-12-15', signups: 0, active: 3, messages: 20, games: 4, episodes: 0 },
      { day: '2026-12-16', signups: 2, active: 0, messages: 0, games: 0, episodes: 0 },
    ]);
    expect(s.signups).toHaveBeenCalledWith(day('2026-12-14'));
  });

  it('compte le retour à J1 et J7, jours terminés seulement, dans le fuseau de la personne', async () => {
    const s = store();
    const person = (createdAt: string, days: string[], timezone = 'UTC') => ({
      createdAt: new Date(createdAt),
      timezone,
      days: days.map(day),
    });
    vi.mocked(s.cohort).mockResolvedValue([
      person('2026-12-01T10:00:00Z', ['2026-12-02', '2026-12-08']),
      person('2026-12-08T10:00:00Z', ['2026-12-10']),
      // Inscrit le 15 à 2 h à Tokyo alors qu'il est le 14 en UTC : J1 = 16, pas encore terminé.
      person('2026-12-14T17:00:00Z', ['2026-12-16'], 'Asia/Tokyo'),
    ]);
    expect(await new AdminStatsService(s).retention(30, now)).toEqual({
      d1: { users: 2, returned: 1 },
      d7: { users: 2, returned: 1 },
      weeks: [
        { week: '2026-11-30', users: 1, returned: 1 },
        { week: '2026-12-07', users: 1, returned: 0 },
      ],
    });
    expect(s.cohort).toHaveBeenCalledWith(day('2026-11-17'));
  });

  it('répartit les inscrits, l’âge par tranche seulement', async () => {
    expect(await new AdminStatsService(store()).breakdown(now)).toEqual({
      levels: { A1: 4 },
      goals: { WORK: 4 },
      locales: { fr: 4 },
      ages: { '18-': 1, '19-25': 2, '26-35': 1, '36+': 3, unknown: 5 },
      episodes: { ep1: 2 },
    });
  });
});
