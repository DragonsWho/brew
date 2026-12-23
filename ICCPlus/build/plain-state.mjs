// The automatic players (src/lib/analysis) run the engine in a worker, where nobody watches its state: there $state is a plain value and
// SvelteMap a Map, as on a server. Only in the build; the dev server gives a worker the same modules as the page, and it plays slower.
import { compileModule } from 'svelte/compiler'

/** @returns {import('vite').Plugin} */
export const plainState = () => ({
  name: 'plain-state',
  enforce: 'post',
  resolveId: { order: 'pre', handler(id) { if (id === 'svelte/reactivity') return '\0plain-reactivity' } },
  load(id) { if (id === '\0plain-reactivity') return 'export const SvelteMap = Map, SvelteSet = Set;' },
  transform(code, id) {
    if (!/\.svelte\.ts$/.test(id.split('?')[0])) return
    const { js } = compileModule(code, { filename: id, generate: 'server', dev: false })
    return { code: js.code, map: js.map }
  },
})
