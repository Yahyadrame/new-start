import type { Page } from '@playwright/test';

const jade = {
  slug: 'jade',
  name: 'Jade',
  initials: 'J',
  roleFr: 'Amie',
  category: 'DAILY',
  accent: 'en-US',
  bioFr: 'Ta colocataire.',
  interests: ['Séries'],
  level: 'B1',
};
const day = (n: number) => `2026-11-${String(15 + n).padStart(2, '0')}`;

/** Une session simulée et des réponses d'API fixes : on vérifie l'interface, pas le serveur. */
export async function signedIn(page: Page, role: 'USER' | 'ADMIN' = 'USER') {
  const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/api/auth/refresh', (r) =>
    r.fulfill(
      json({
        accessToken: 'jeton-de-test',
        expiresInSeconds: 900,
        user: { id: 'u1', firstName: 'Awa', goal: 'TRAVEL', level: 'A2' },
      }),
    ),
  );
  await page.route('**/api/conversations', (r) =>
    r.fulfill(
      json([
        {
          id: 'c1',
          agent: jade,
          lastMessage: { author: 'AGENT', text: 'See you tomorrow!' },
          lastMessageAt: '2026-11-21T09:00:00Z',
          unreadCount: 2,
        },
      ]),
    ),
  );
  await page.route('**/api/conversations/c1/messages*', (r) =>
    r.fulfill(
      json({
        items: [
          {
            id: 'm2',
            author: 'AGENT',
            text: 'Nice! Where are you going?',
            translationFr: null,
            deleted: false,
            createdAt: '2026-11-21T09:01:00Z',
            correction: null,
          },
          {
            id: 'm1',
            author: 'USER',
            text: 'I go to Dakar yesterday.',
            translationFr: null,
            deleted: false,
            createdAt: '2026-11-21T09:00:00Z',
            correction: { better: 'I went to Dakar yesterday.', whyFr: 'Passé : went.' },
          },
        ],
        nextCursor: null,
      }),
    ),
  );
  await page.route('**/api/conversations/search*', (r) =>
    r.fulfill(
      json({
        items: [
          {
            messageId: 'm1',
            conversationId: 'c1',
            author: 'USER',
            excerpt: 'I go to Dakar yesterday.',
            createdAt: '2026-11-21T09:00:00Z',
            agent: { slug: 'jade', name: 'Jade', initials: 'J' },
          },
        ],
      }),
    ),
  );
  await page.route('**/api/conversations/c1/read', (r) => r.fulfill({ status: 204 }));
  await page.route('**/api/conversations/voice-availability', (r) =>
    r.fulfill(json({ available: true })),
  );
  await page.route('**/api/topics', (r) =>
    r.fulfill(json([{ slug: 'travel', nameFr: 'Voyage', agentCount: 1 }])),
  );
  await page.route('**/api/agents*', (r) => r.fulfill(json([{ ...jade, topic: null }])));
  await page.route('**/api/statuses', (r) =>
    r.fulfill(
      json([
        {
          postId: 'p1',
          agent: { slug: 'jade', name: 'Jade', initials: 'J', accent: 'en-US' },
          kind: 'WORD',
          headline: 'Mot du jour',
          bodyEn: 'borrow',
          bodyFr: 'emprunter',
          day: '2026-12-12',
          viewed: false,
        },
      ]),
    ),
  );
  await page.route('**/api/admin/stats/overview', (r) =>
    r.fulfill(json({ users: 1248, activeDay: 176, activeWeek: 600, activeMonth: 900 })),
  );
  await page.route('**/api/admin/stats/daily?*', (r) =>
    r.fulfill(
      json(
        Array.from({ length: 14 }, (_, i) => ({
          day: day(i),
          signups: 5 + (i % 4),
          active: 120 + i * 4,
          messages: 500 - i * 3,
          games: 20,
          episodes: 8 + i,
        })),
      ),
    ),
  );
  await page.route('**/api/admin/stats/breakdown', (r) =>
    r.fulfill(
      json({
        levels: { A1: 31, A2: 28, B1: 22, B2: 13, C1: 6 },
        goals: { WORK: 44, STUDIES: 31, TRAVEL: 25 },
        locales: { fr: 81, wo: 12, en: 7 },
        ages: { '18-': 22, '19-25': 46, '26-35': 23, '36+': 9, unknown: 0 },
        episodes: { s1e01: 74 },
      }),
    ),
  );
  await page.route('**/api/admin/stats/retention?*', (r) =>
    r.fulfill(
      json({
        d1: { users: 50, returned: 21 },
        d7: { users: 40, returned: 8 },
        weeks: [{ week: '2026-11-30', users: 40, returned: 8 }],
      }),
    ),
  );
  await page.route('**/api/admin/content/episodes', (r) =>
    r.fulfill(json([{ id: 's1e01', title: 'Premier jour', completed: 30, rate: 0.3 }])),
  );
  await page.route('**/api/admin/todo', (r) =>
    r.fulfill(json({ draftStatuses: 3, plannedAnnouncements: 1 })),
  );
  await page.route('**/api/health/ready', (r) =>
    r.fulfill(
      json({
        status: 'ok',
        checks: { database: 'up' },
        ai: { llm: 'real', stt: 'fake', tts: 'fake', vision: 'fake' },
      }),
    ),
  );
  await page.route('**/api/admin/plans', (r) =>
    r.fulfill(
      json([
        {
          code: 'monthly',
          nameFr: 'Mensuel',
          periodDays: 30,
          renews: true,
          prices: [
            { currency: 'USD', amountMinor: 499 },
            { currency: 'XOF', amountMinor: 2500 },
          ],
        },
      ]),
    ),
  );
  await page.route('**/api/admin/agents', (r) =>
    r.fulfill(
      json({
        agents: [
          {
            slug: 'jade',
            name: 'Jade',
            initials: 'JA',
            category: 'Quotidien',
            level: 'B1',
            isActive: true,
            isPremium: false,
            conversations: 30,
          },
        ],
        topics: [{ slug: 'love', nameFr: 'Amour', adultOnly: true, agents: 8 }],
        totalConversations: 40,
      }),
    ),
  );
  await page.route('**/api/admin/users?*', (r) =>
    r.fulfill(
      json({
        items: [
          {
            id: 'u1',
            contact: 'a•••@gmail.com',
            level: 'A2',
            lastActiveDay: '2026-12-16',
            createdAt: '2026-12-01T08:00:00Z',
            suspended: false,
          },
        ],
        nextCursor: null,
        total: 1248,
        suspended: 3,
      }),
    ),
  );
  await page.route('**/api/admin/security', (r) =>
    r.fulfill(json({ enabled: false, verified: false, required: false })),
  );
  await page.route('**/api/admin/log?*', (r) =>
    r.fulfill(
      json({
        items: [
          {
            id: 'l1',
            admin: 'Admin',
            action: 'announcement',
            detail: 'Annonce « Bonjour » publiée',
            target: null,
            createdAt: '2026-12-17T10:00:00Z',
          },
        ],
        nextCursor: null,
      }),
    ),
  );
  await page.route('**/api/announcements/banner', (r) => r.fulfill(json(null)));
  await page.route('**/api/admin/announcements', (r) =>
    r.fulfill(
      json(
        [
          ['n1', 'Nouveau jeu disponible', '2026-12-01T00:00:00Z', '2999-12-20T12:00:00Z'],
          ['n2', 'Bonne année', '2999-01-01T12:00:00Z', null],
          ['n3', 'Bienvenue', '2020-01-01T00:00:00Z', '2020-12-02T12:00:00Z'],
        ].map(([id, title, startsAt, endsAt]) => ({
          id,
          title,
          body: title,
          startsAt,
          endsAt,
          channels: ['status', 'banner'],
          button: null,
          views: 12,
        })),
      ),
    ),
  );
  await page.route('**/api/admin/statuses/log', (r) =>
    r.fulfill(
      json([
        {
          id: 'l1',
          admin: 'Awa',
          action: 'import',
          detail: '12 ajoutées sur 15 lues',
          createdAt: new Date().toISOString(),
        },
      ]),
    ),
  );
  await page.route('**/api/admin/statuses?*', (r) =>
    r.fulfill(
      json({
        total: 1,
        counts: { DRAFT: 0, APPROVED: 1, ARCHIVED: 0 },
        items: [
          {
            id: 'i1',
            kind: 'WORD',
            topicSlug: null,
            agentSlug: null,
            level: null,
            headline: 'Mot du jour',
            bodyEn: 'borrow',
            bodyFr: 'emprunter',
            source: 'seed',
            state: 'APPROVED',
            agentName: null,
            views: 12,
          },
        ],
      }),
    ),
  );
  await page.route('**/api/statuses/*/view', (r) => r.fulfill({ status: 204 }));
  await page.route('**/api/notifications/unread-count', (r) => r.fulfill(json({ count: 2 })));
  await page.route('**/api/notifications', (r) =>
    r.fulfill(
      json([
        {
          id: 'n1',
          kind: 'reminder',
          title: 'Ton rappel du jour',
          body: 'Quelques minutes d’anglais aujourd’hui ? Ta série compte sur toi.',
          createdAt: new Date().toISOString(),
          read: false,
        },
        {
          id: 'n2',
          kind: 'reminder',
          title: 'Ton rappel du jour',
          body: 'Quelques minutes d’anglais aujourd’hui ? Ta série compte sur toi.',
          createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
          read: true,
        },
      ]),
    ),
  );
  await page.route('**/api/me', (r) =>
    r.fulfill(
      json({
        id: 'u1',
        firstName: 'Awa',
        goal: 'TRAVEL',
        interests: ['MUSIC'],
        birthYear: 2000,
        level: 'A2',
        theme: 'SYSTEM',
        reminderTime: null,
        timezone: 'Africa/Dakar',
        dailyGoalMin: 15,
        preferredAccent: 'en-US',
        dataSaver: false,
        chatBackground: 'NONE',
        avatar: null,
        pausedUntil: null,
        role,
      }),
    ),
  );
  await page.route('**/api/notebook', (r) =>
    r.fulfill(
      json([
        {
          id: 'e1',
          original: 'I go to Dakar yesterday.',
          better: 'I went to Dakar yesterday.',
          whyFr: 'Passé : went.',
          createdAt: '2026-11-20T09:00:00Z',
        },
      ]),
    ),
  );
  await page.route('**/api/reviews/due', (r) =>
    r.fulfill(
      json([{ id: 'c1', expressionId: 1, text: 'You know', meaningFr: 'tu sais', due: day(0) }]),
    ),
  );
  await page.route('**/api/games/daily', (r) =>
    r.fulfill(
      json({
        day: '2026-11-21',
        done: false,
        questions: [
          {
            kind: 'TRUE_FALSE',
            expressionId: 1,
            text: 'You know',
            meaningFr: 'tu sais',
            answer: true,
          },
        ],
      }),
    ),
  );
  await page.route('**/api/games/true-false/questions*', (r) =>
    r.fulfill(
      json([
        {
          kind: 'TRUE_FALSE',
          expressionId: 2,
          text: 'No way',
          meaningFr: 'impossible',
          answer: true,
        },
      ]),
    ),
  );
  // Épisode 1 ouvert, la suite fermée ; « J'ai terminé » marque le premier comme fait.
  const series = (first: 'available' | 'done') =>
    json({
      episodes: Array.from({ length: 7 }, (_, i) => ({
        id: `s1e0${i + 1}`,
        status: i === 0 ? first : 'locked',
      })),
    });
  await page.route('**/api/series/s1', (r) => r.fulfill(series('available')));
  await page.route('**/api/episodes/s1e01/progress', (r) => r.fulfill(series('done')));
  await page.route('**/api/episodes/s1e01/scene', (r) =>
    r.fulfill(
      json({
        speaker: 'jade',
        reply: 'Nice to meet you, Awa. Where are you from?',
        fix: { better: 'My name is Awa.', why: 'Il manque le verbe « is ».' },
      }),
    ),
  );
  await page.route('**/api/progress', (r) =>
    r.fulfill(
      json({
        xp: 250,
        level: 3,
        levelXp: 50,
        nextLevelXp: 100,
        streakDays: 4,
        week: Array.from({ length: 7 }, (_, i) => ({ day: day(i), minutes: i * 3 })),
        figures: { messages: 21, games: 5, weekXp: 130, activeDays: 4 },
      }),
    ),
  );
}
