import { describe, expect, it } from 'vitest';
import { episodeStatuses } from './unlock.js';

const ids = ['a', 'b', 'c'];
const statuses = (done: [string, string][], today: string) =>
  episodeStatuses(ids, new Map(done), today).map((e) => e.status);

describe('episodeStatuses', () => {
  it('n’ouvre que le premier au départ', () => {
    expect(statuses([], '2026-12-03')).toEqual(['available', 'locked', 'locked']);
  });

  it('garde le suivant fermé le jour même', () => {
    expect(statuses([['a', '2026-12-03']], '2026-12-03')).toEqual(['done', 'locked', 'locked']);
  });

  it('ouvre le suivant, et lui seul, à partir du lendemain', () => {
    expect(statuses([['a', '2026-12-03']], '2026-12-04')).toEqual(['done', 'available', 'locked']);
    expect(statuses([['a', '2026-12-03']], '2027-01-01')).toEqual(['done', 'available', 'locked']);
  });
});
