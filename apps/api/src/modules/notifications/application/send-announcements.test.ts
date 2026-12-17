import { describe, expect, it, vi } from 'vitest';
import {
  BATCH_SIZE,
  type AnnouncementsOutbox,
  type DueAnnouncement,
  SendAnnouncements,
} from './send-announcements.js';

const due: DueAnnouncement = {
  id: 'a1',
  title: 'Nouveau jeu',
  body: 'Viens jouer.',
  path: '/games',
};
const NOW = new Date('2026-12-17T10:00:00Z');
const ids = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `u${from + i}`);

const make = (batches: string[][], announcements: DueAnnouncement[] = [due]) => {
  const queue = [...batches];
  const outbox = {
    claimDue: vi.fn().mockResolvedValue(announcements),
    userBatch: vi.fn().mockImplementation(async () => queue.shift() ?? []),
    record: vi
      .fn()
      .mockImplementation(async (_a: DueAnnouncement, users: string[]) => users.length),
  } satisfies AnnouncementsOutbox;
  return outbox;
};

describe('SendAnnouncements', () => {
  it('écrit les notifications par lots et continue après le dernier identifiant', async () => {
    const outbox = make([ids(BATCH_SIZE), ids(3, BATCH_SIZE)]);
    expect(await new SendAnnouncements(outbox).execute(NOW)).toBe(BATCH_SIZE + 3);
    expect(outbox.userBatch.mock.calls).toEqual([
      [null, BATCH_SIZE],
      [`u${BATCH_SIZE - 1}`, BATCH_SIZE],
    ]);
    expect(outbox.record).toHaveBeenCalledTimes(2);
  });

  it('ne fait rien quand aucune annonce n’est due ou qu’aucun compte ne reste', async () => {
    expect(await new SendAnnouncements(make([], [])).execute(NOW)).toBe(0);
    expect(await new SendAnnouncements(make([])).execute(NOW)).toBe(0);
  });

  it('envoie le push à chaque appareil, avec la page du bouton, et retire un appareil disparu', async () => {
    const outbox = make([['u1', 'u2']]);
    const sender = { send: vi.fn().mockResolvedValueOnce('sent').mockResolvedValue('gone') };
    const subscriptions = {
      forUser: vi.fn().mockImplementation(async (id: string) => [{ endpoint: `e-${id}` }]),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    await new SendAnnouncements(outbox, {
      sender,
      subscriptions,
    } as unknown as ConstructorParameters<typeof SendAnnouncements>[1]).execute(NOW);
    expect(sender.send).toHaveBeenCalledTimes(2);
    expect(sender.send.mock.calls[0]?.[1]).toEqual({
      title: 'Nouveau jeu',
      body: 'Viens jouer.',
      url: '/games',
    });
    expect(subscriptions.remove).toHaveBeenCalledWith('e-u2');
  });

  it('renvoie vers Notifications quand l’annonce n’a pas de bouton', async () => {
    const outbox = make([['u1']], [{ ...due, path: null }]);
    const sender = { send: vi.fn().mockResolvedValue('sent') };
    const subscriptions = {
      forUser: vi.fn().mockResolvedValue([{ endpoint: 'e' }]),
      remove: vi.fn(),
    };
    await new SendAnnouncements(outbox, {
      sender,
      subscriptions,
    } as unknown as ConstructorParameters<typeof SendAnnouncements>[1]).execute(NOW);
    expect(sender.send.mock.calls[0]?.[1].url).toBe('/notifications');
  });
});
