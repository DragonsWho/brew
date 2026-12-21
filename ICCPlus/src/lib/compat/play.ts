// Editor side of the compatibility play proxy (public/play-sw.js, docs/compat.md).

const CACHE = 'cafeicc-play';
const SCOPE = 'play/';

export function playSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof caches !== 'undefined'
        && window.isSecureContext;
}

async function ensureWorker(): Promise<void> {
    const reg = await navigator.serviceWorker.register('play-sw.js', { scope: SCOPE });
    const sw = reg.installing || reg.waiting || reg.active;
    if (sw && sw.state !== 'activated') {
        await new Promise<void>((resolve) => {
            sw.addEventListener('statechange', () => { if (sw.state === 'activated') resolve(); });
        });
    }
}

/** Stores the session and returns the URL that plays `projectJson` on the viewer found at `base`. */
export async function preparePlay(id: string, base: string, projectJson: string): Promise<string> {
    await ensureWorker();
    const root = new URL(`${SCOPE}${id}/`, location.href).href;
    const cache = await caches.open(CACHE);
    await cache.put(root + '__base', new Response(base, { headers: { 'content-type': 'text/plain' } }));
    await cache.put(root + 'project.json', new Response(projectJson, {
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    }));
    return root;
}
