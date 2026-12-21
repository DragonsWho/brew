// Plays the edited project on the game's own viewer (docs/compat.md): its index.html, with every relative file
// still coming from the game's address and project.json replaced, in the sandbox of public/play.html.

// Runs before the game's scripts. A sandboxed page has no storage of its own; the viewers expect one.
function setup() {
    const store = () => {
        const m = new Map<string, string>();
        return {
            getItem: (k: string) => m.get(String(k)) ?? null, setItem: (k: string, v: string) => { m.set(String(k), String(v)); },
            removeItem: (k: string) => { m.delete(String(k)); }, clear: () => m.clear(),
            key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }
        };
    };
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { value: store() });
    // Saves inside a preview do not outlive it: every database looks impossible to open, as in a private window.
    Object.defineProperty(window, 'indexedDB', { value: {
        open: () => { const r: any = {}; setTimeout(() => r.onerror?.({ target: r })); return r; },
        deleteDatabase: () => { const r: any = {}; setTimeout(() => r.onsuccess?.({ target: r })); return r; }
    } });

    const text = document.getElementById('cafeicc-project')!.textContent!;
    const project = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    // Any path: viewers rewritten for other hosts ask for js/project.json and the like.
    const swap = (url: any) => (/(^|\/)project\.json([?#]|$)/.test(String(url?.url ?? url)) ? project : url);
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: any, ...rest: any[]) {
        return (open as any).call(this, method, swap(url), ...rest);
    };
    const fetch = window.fetch;
    window.fetch = (url: any, init?: RequestInit) => { const to = swap(url); return fetch(to, to === url ? init : undefined); };
}

/** The page to show: `html` is the game's own index.html, `base` its folder. */
export function playPage(html: string, base: string, project: any): string {
    const json = JSON.stringify(project).replace(/</g, '\\u003c');
    const head = `<base href="${base.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`
        + `<script type="application/json" id="cafeicc-project">${json}</script><script>(${setup})()</script>`;
    const at = html.match(/<head\b[^>]*>/i) ?? html.match(/<html\b[^>]*>/i);
    if (at) {
        const end = at.index! + at[0].length;
        return html.slice(0, end) + head + html.slice(end);
    }
    const doctype = html.match(/^\s*<!doctype[^>]*>/i)?.[0] ?? '';
    return doctype + head + html.slice(doctype.length);
}

const tabs = new Map<MessageEventSource, () => Promise<{ html: string; title: string }>>();

/** Opens a preview tab; `page` is asked again whenever that tab is reloaded. Call it directly from a click. */
export function openPlay(page: () => Promise<{ html: string; title: string }>) {
    if (!tabs.size) window.addEventListener('message', async (e) => {
        const make = e.source && tabs.get(e.source);
        if (!make || e.origin !== location.origin || e.data !== 'cafeicc-play-ready') return;
        (e.source as Window).postMessage({ type: 'cafeicc-play', ...await make() }, location.origin);
    });
    const tab = window.open('play.html', '_blank');
    if (!tab) throw new Error('The browser blocked the preview tab. Allow pop-ups for this page.');
    tabs.set(tab, page);
}
