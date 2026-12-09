import process from 'node:process';
import withSerwistInit from '@serwist/next';
import { fileURLToPath, URL } from 'node:url';
import { apiRewrites } from './api-rewrites.mjs';
import { redirects } from './redirects.mjs';
import { securityHeaders } from './security-headers.mjs';

// Service worker (NS-305) : compilé depuis src/sw/sw.ts vers public/sw.js (fichier généré, hors git).
// Absent en développement. Les sons ne sont pas mis en cache d'avance : ils viendront avec les jeux hors ligne.
const withSerwist = withSerwistInit({
  swSrc: 'src/sw/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  additionalPrecacheEntries: [{ url: '/offline', revision: process.env.GITHUB_SHA ?? 'dev' }],
  manifestTransforms: [
    (entries) => ({
      manifest: entries.filter((e) => !/^public\/(audio\/|sw\.js|swe-worker-)/.test(e.url)),
      warnings: [],
    }),
  ],
});

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['@newstart/ui'],
  reactStrictMode: true,
  poweredByHeader: false,
  // Image Docker (NS-004) : serveur autonome ; la racine du monorepo permet d'y inclure packages/ui.
  output: 'standalone',
  redirects: async () => redirects(),
  rewrites: async () => apiRewrites(),
  headers: async () => securityHeaders(),
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
};

export default withSerwist(config);
