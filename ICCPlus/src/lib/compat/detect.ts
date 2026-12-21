// Compatibility mode (docs/compat.md): find a game's address from a link and the engine it ships with.
// Pure functions + one orchestrator with an injected fetch, so all of it is unit-testable.

export const CAFE_API = 'https://cyoa.cafe/api/collections/games/records';

export type GameLink =
    | { kind: 'card'; key: string }   // cyoa.cafe/game/<slug or id>: resolve through the catalog API
    | { kind: 'game'; base: string }; // any game address; base ends with '/'

export type Engine =
    | { line: '2'; version: string; bundle: string }  // ICC Plus 2.x viewer, version embedded in the bundle
    | { line: '1'; version: ''; bundle: string }      // vue-cli era: classic ICC / ICC Plus 1.x (app.<hex8>.js, no marker)
    | { line: 'unknown'; version: ''; bundle: string };

export interface Detected {
    base: string;            // game folder, ends with '/'
    engine: Engine | null;   // null: no viewer bundle found next to the game
    stamp: string;           // project.json "version" ('' if none or embedded)
    projectUrl: string | null; // separate project.json, or null when it is embedded in the bundle
}

/** Card links go through the API, everything else is taken as the game's own address. */
export function parseLink(input: string): GameLink | null {
    let u: URL;
    try { u = new URL(input.trim()); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const card = u.hostname.replace(/^www\./, '') === 'cyoa.cafe' && u.pathname.match(/^\/game\/([^/]+)/);
    if (card) return { kind: 'card', key: decodeURIComponent(card[1]) };
    return { kind: 'game', base: gameBase(u) };
}

/** Folder of a game page: drops index.html / project.json / query and hash. */
export function gameBase(u: URL): string {
    let path = u.pathname;
    if (!path.endsWith('/')) path = path.replace(/\/[^/]*\.[a-z0-9]+$/i, '/').replace(/([^/])$/, '$1/');
    return `${u.origin}${path}`;
}

/** Catalog API query for a card key (current slug or record id). */
export function cardQuery(key: string): string {
    const k = key.replace(/["\\]/g, '');
    const filter = `(slug="${k}"||id="${k}")`;
    return `${CAFE_API}?perPage=1&fields=id,slug,title,iframe_url&filter=${encodeURIComponent(filter)}`;
}

const APP = /(^|\/)app(\.[^/'"]*)?\.js$/i;

/** Script URLs of the viewer in a game's index.html: app bundles (legacy builds skipped), or the
 *  2.9+ viewer loader `js/core.js` (it injects the app bundle itself, see appFromCore). */
export function viewerScripts(html: string): string[] {
    const out: string[] = [];
    for (const m of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)) {
        const src = m[1];
        if ((APP.test(src) || /(^|\/)core\.js$/i.test(src)) && !/legacy/i.test(src)) out.push(src);
    }
    return out;
}

/** The app bundle path that core.js (ICCPlus_Viewer/build-core.js) adds: `'./js/app.<hash>.js'`. */
export function appFromCore(coreJs: string): string | null {
    const m = coreJs.match(/['"]\.?\/?(js\/app\.[\w-]+\.js)['"]/);
    return m && !/legacy/i.test(m[1]) ? m[1] : null;
}

// Every upstream v2 build (v2.0.0 .. v2.11.4) keeps this minified shape: `="2.9.16",x={selFilterBlurIsOn`
// (tools/fieldver/engine_print.py, checked on all 138 tags).
// Betas embed e.g. "2.0.0-beta-0.9" and reuse the vue-cli style name app.c533aa25.js, so the string wins.
const V2 = /="(2\.\d+\.\d+(?:-[\w.-]+)?)",[\w$]+=\{selFilterBlurIsOn/;

export function engineOf(bundleName: string, js: string): Engine {
    const v = js.match(V2);
    if (v) return { line: '2', version: v[1], bundle: bundleName };
    if (/(^|\/)app\.[0-9a-f]{8}\.js$/.test(bundleName)) return { line: '1', version: '', bundle: bundleName };
    return { line: 'unknown', version: '', bundle: bundleName };
}

type Fetch = (url: string) => Promise<{ ok: boolean; text(): Promise<string> }>;

/** Reads the game's index.html, its viewer bundle and project.json; never throws on a missing file. */
export async function detect(base: string, fetchFn: Fetch = fetch): Promise<Detected> {
    const get = async (url: string) => {
        try { const r = await fetchFn(url); return r.ok ? await r.text() : null; } catch { return null; }
    };
    base = gameBase(new URL(base));
    const res: Detected = { base, engine: null, stamp: '', projectUrl: null };
    const html = await get(base);
    for (const src of html ? viewerScripts(html) : []) {
        let url = new URL(src, base).href;
        let js = await get(url);
        if (js && !APP.test(src)) { // core.js loader: follow it to the app bundle
            const app = appFromCore(js);
            js = app ? await get((url = new URL(app, base).href)) : null;
        }
        if (js) { res.engine = engineOf(url, js); break; }
    }
    const pj = await get(new URL('project.json', base).href);
    if (pj) {
        res.projectUrl = new URL('project.json', base).href;
        try { const v = JSON.parse(pj)?.version; if (typeof v === 'string') res.stamp = v; } catch { /* not json */ }
    }
    return res;
}
