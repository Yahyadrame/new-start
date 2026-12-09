import { beforeAll, describe, expect, it, vi } from 'vitest';

const options: Record<string, unknown>[] = [];
let started = 0;
const listeners: string[] = [];

vi.mock('serwist', () => ({
  Serwist: class {
    constructor(opts: Record<string, unknown>) {
      options.push(opts);
    }
    addEventListeners() {
      started += 1;
    }
  },
  CacheFirst: class {
    constructor(readonly opts: unknown) {}
  },
  NetworkFirst: class {
    constructor(readonly opts: unknown) {}
  },
  ExpirationPlugin: class {
    constructor(readonly opts: unknown) {}
  },
}));

beforeAll(async () => {
  vi.stubGlobal('self', {
    __SW_MANIFEST: [{ url: '/offline', revision: 'x' }],
    addEventListener: (type: string) => listeners.push(type),
  });
  await import('./sw');
});

type Matcher = (arg: unknown) => boolean;

describe('service worker', () => {
  it('met en cache d’avance la liste du build et active le worker tout de suite', () => {
    expect(options[0]).toMatchObject({
      precacheEntries: [{ url: '/offline', revision: 'x' }],
      skipWaiting: true,
      clientsClaim: true,
    });
    expect(started).toBe(1);
  });

  it('n’affiche /offline que pour une page (document), jamais pour une API', () => {
    const { entries } = options[0]?.fallbacks as { entries: { url: string; matcher: Matcher }[] };
    expect(entries[0]?.url).toBe('/offline');
    expect(entries[0]?.matcher({ request: { destination: 'document' } })).toBe(true);
    expect(entries[0]?.matcher({ request: { destination: '' } })).toBe(false);
  });

  it('ne met en cache que les fichiers du build, pas l’API', () => {
    const [rule] = options[0]?.runtimeCaching as { matcher: Matcher }[];
    expect(rule?.matcher({ url: new URL('https://x.test/_next/static/a.js') })).toBe(true);
    expect(rule?.matcher({ url: new URL('https://x.test/api/progress') })).toBe(false);
  });

  it('garde la page /play pour jouer hors connexion, et rien d’autre', () => {
    const rule = (options[0]?.runtimeCaching as { matcher: Matcher }[])[1];
    const doc = { destination: 'document' };
    expect(rule?.matcher({ request: doc, url: new URL('https://x.test/play') })).toBe(true);
    expect(rule?.matcher({ request: doc, url: new URL('https://x.test/profile') })).toBe(false);
    expect(
      rule?.matcher({ request: { destination: '' }, url: new URL('https://x.test/play') }),
    ).toBe(false);
  });

  it('branche les notifications push dans le même worker', () => {
    expect(listeners).toEqual(['push', 'notificationclick']);
  });
});
