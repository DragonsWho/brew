// cafeicc compatibility play (docs/compat.md): runs a game on its OWN viewer with the editor's project.
// Scope: <site>/play/. A session lives in Cache Storage (the worker may be stopped any time):
//   play/<id>/__base          -> text: the game's folder on its host (ends with '/')
//   play/<id>/project.json    -> the edited project, written by the editor ($lib/compat/play.ts)
// Every other file under play/<id>/ is fetched from <base> (cafe hosting sends CORS *) and served
// same-origin, so the old viewer's relative `project.json` request lands on the editor's copy.
const CACHE = 'cafeicc-play';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url);
    const scope = new URL(self.registration.scope);
    if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
    const rest = url.pathname.slice(scope.pathname.length);       // <id>/path/in/game
    const slash = rest.indexOf('/');
    if (slash < 1) return;
    e.respondWith(serve(rest.slice(0, slash), rest.slice(slash + 1), url));
});

async function serve(id, path, url) {
    const cache = await caches.open(CACHE);
    const prefix = new URL(`${id}/`, self.registration.scope).href;
    // project.json under any path the viewer may use (pipeline-rewritten viewers ask for js/project.json)
    if (/(^|\/)project\.json$/.test(path)) {
        const own = await cache.match(prefix + 'project.json');
        if (own) return own;
    }
    const baseRes = await cache.match(prefix + '__base');
    if (!baseRes) return new Response('cafeicc play: session expired, press Play in the editor again', { status: 410 });
    const base = await baseRes.text();
    const target = new URL(path || 'index.html', base);
    target.search = url.search;
    try {
        const r = await fetch(target.href, { mode: 'cors', credentials: 'omit' });
        const headers = new Headers();
        for (const h of ['content-type', 'cache-control', 'last-modified', 'etag']) {
            const v = r.headers.get(h);
            if (v) headers.set(h, v);
        }
        return new Response(await r.arrayBuffer(), { status: r.status, statusText: r.statusText, headers });
    } catch (err) {
        return new Response(`cafeicc play: could not fetch ${target.href} (${err})`, { status: 502 });
    }
}
