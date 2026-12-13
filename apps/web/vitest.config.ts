import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    // Les parcours de formulaire prennent 1 s au repos mais plus de 5 s sur une machine chargée.
    testTimeout: 15_000,
    include: ['src/**/*.test.{ts,tsx}', 'e2e/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: [
        'src/**/*.{ts,tsx}',
        'e2e/config.ts',
        'api-rewrites.mjs',
        'redirects.mjs',
        'security-headers.mjs',
      ],
      exclude: ['src/**/*.test.{ts,tsx}'],
    },
  },
});
