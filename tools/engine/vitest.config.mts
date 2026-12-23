// The engine bench (bench.mjs) runs play.ts under vitest: it compiles the runes modules of the chosen core/.
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  plugins: [svelte({ configFile: false, compilerOptions: { dev: false } })],
  resolve: { conditions: process.env.ENGINE_TEST ? ['browser'] : undefined, alias: { 'esm-env': `${root}tools/engine/esm-env.mjs`, $core: process.env.ENGINE_CORE!, $lib: process.env.ENGINE_LIB ?? `${root}ICCPlus/src/lib` } },
  cacheDir: process.env.ENGINE_CACHE,
  test: { root, include: [`tools/engine/${process.env.ENGINE_TEST ?? 'play.ts'}`], environment: 'happy-dom', testTimeout: 0, silent: true, dangerouslyIgnoreUnhandledErrors: true },
});
