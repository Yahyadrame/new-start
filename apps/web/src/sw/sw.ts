import { CacheFirst, ExpirationPlugin, NetworkFirst, type PrecacheEntry, Serwist } from 'serwist';
import { type PushScope, registerPush } from './push';

/**
 * Service worker de New Start (NS-305, NS-611), compilé par Serwist vers public/sw.js.
 * Hors connexion : l'interface (fichiers du build) est en cache, et une page qu'on ne peut pas
 * charger affiche /offline. Les réponses de l'API ne sont jamais mises en cache : elles sont privées.
 */
// Serwist cherche le texte exact `self.__SW_MANIFEST` pour y injecter la liste des fichiers.
declare const self: PushScope & { __SW_MANIFEST: (PrecacheEntry | string)[] };

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: [
    {
      // Fichiers du build : leur nom change à chaque version, donc sans risque d'être périmés.
      matcher: ({ url }) => url.pathname.startsWith('/_next/static/'),
      handler: new CacheFirst({
        cacheName: 'next-static',
        plugins: [new ExpirationPlugin({ maxEntries: 128, maxAgeSeconds: 30 * 24 * 60 * 60 })],
      }),
    },
    {
      // La page des jeux : la dernière version vue sert hors connexion (elle ne contient aucune donnée privée).
      matcher: ({ request, url }) => request.destination === 'document' && url.pathname === '/play',
      handler: new NetworkFirst({ cacheName: 'pages', networkTimeoutSeconds: 4 }),
    },
  ],
  fallbacks: {
    entries: [{ url: '/offline', matcher: ({ request }) => request.destination === 'document' }],
  },
});

serwist.addEventListeners();
registerPush(self);
