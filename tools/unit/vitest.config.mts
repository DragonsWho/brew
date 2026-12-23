// Unit tests (docs/testing.md 3e): pure functions of core/ and the apps, no browser.
// Run from the repo root: `npm test` (= vitest run --config tools/unit/vitest.config.mts).
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // .svelte.ts modules use runes: compile them like the apps do.
  plugins: [svelte({ configFile: false })],
  resolve: {
    conditions: ['browser'], // svelte's own: without it effects never run (history.test.ts)
    alias: { $core: r('../../core'), $lib: r('../../ICCPlus/src/lib') },
  },
  test: {
    root: r('../..'),
    include: ['tools/unit/**/*.test.ts'],
    environment: 'node',
  },
});
