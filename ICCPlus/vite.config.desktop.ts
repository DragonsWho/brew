import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath, URL } from 'node:url'
import { words } from '../tools/words/plugin.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [words(), svelte()],
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL('./src/lib', import.meta.url)),
      // shared by both apps (game engine, rendering); see docs/map.md
      $core: fileURLToPath(new URL('../core', import.meta.url))
    }
  },
  base: './',
  // The picture encoder (lighten.worker.ts) is a module.
  worker: { format: 'es' },
  build: {
    assetsDir: 'assets',
    outDir: 'dist/desktop',
    cssCodeSplit: true,
    rolldownOptions: {
      input: 'index.html',
      output: {
        entryFileNames: 'js/app.d3103a3b.js',
        chunkFileNames: 'js/[name].ae283b72.js',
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
              return 'css/chunk-vendors.ebaa52b5[extname]';
            }
            return 'css/app.e7eb167a[extname]';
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
