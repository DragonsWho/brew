import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath, URL } from 'node:url'
import legacy from '@vitejs/plugin-legacy'
import { plainState } from './build/plain-state.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    svelte(),
    legacy({
      // The browsers the page lets into the modern build anyway (it asks for import.meta.resolve). By default the plugin
      // adds es2020 to them, which turns the private fields of Svelte into WeakMaps: 20 % slower.
      modernTargets: ['chrome >= 105', 'edge >= 105', 'firefox >= 106', 'safari >= 16.4', 'ios_saf >= 16.4'],
      targets: [
        'chrome >= 49',
        'firefox >= 45',
        'safari >= 10',
        'ios_saf >= 10',
        'edge >= 15',
        'android >= 7',
      ],
      additionalLegacyPolyfills: [
        'core-js/features/dom-collections',
        'whatwg-fetch',
        'abortcontroller-polyfill/dist/polyfill-patch-fetch',
      ],
    }),
  ],
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL('./src/lib', import.meta.url)),
      // shared by both apps (game engine, rendering); see docs/map.md
      $core: fileURLToPath(new URL('../core', import.meta.url))
    }
  },
  base: './',
  // Modules: the picture encoder (lighten.worker.ts) and the automatic players (analysis/worker.ts).
  worker: { format: 'es', plugins: () => [plainState()] },
  build: {
    assetsDir: 'assets',
    cssCodeSplit: true,
    rolldownOptions: {
      input: fileURLToPath(new URL('./index.html', import.meta.url)),
      output: {
        entryFileNames: 'js/app.[hash].js',
        chunkFileNames: 'js/[name].[hash].js',
        codeSplitting: {
          groups: [
            {
              name: 'chunk-vendors',
              test: /node_modules/,
              priority: 10,
            }
          ],
        },
        assetFileNames: (assetInfo) => {
          const name = assetInfo.names ? assetInfo.names[0] : undefined;
          if (name && name.endsWith('.css')) {
            if (name.includes('vendor') || name.includes('node_modules')) {
              return 'css/chunk-vendors.[hash][extname]';
            }
            return 'css/app.[hash][extname]';
          }
          return 'assets/[name][extname]';
        },
      }
    },
    minify: 'terser',
    terserOptions: {
      mangle:{
        reserved: ['app'],
      }
    }
  }
})
