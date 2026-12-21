// "Save with viewer" for a game that keeps its own engine (docs/compat.md): the viewer files next to the game and
// the game's own media, fetched from its address. Pure, with an injected fetch.

type Get = (url: string) => Promise<Blob | null>;

const TEXT = /\.(html?|js|css)$/i;
const FILE = /["'`(]\s*((?:\.{0,2}\/)*(?:[\w@-]+\/)*[\w@.-]+\.(?:js|css|woff2?|ttf|otf|eot|svg|png|jpe?g|gif|webp|avif|ico|json))(?:[?#][^"'`)]*)?\s*["'`)]/gi;
const ATTR = /\b(?:src|href)\s*=\s*["']?([^"'\s>]+)/gi;

function inside(ref: string, from: string, base: string): string | null {
    try {
        const u = new URL(ref, new URL(from, base));
        u.search = u.hash = '';
        return u.href.startsWith(base) && u.href !== base ? decodeURIComponent(u.href.slice(base.length)) : null;
    } catch { return null; }
}

/** The page without what Cloudflare adds on the way (a script under cdn-cgi/ that only works on its host). */
export const withoutHostScripts = (html: string) => html.replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*cdn-cgi\/(?:(?!<\/script>)[\s\S])*<\/script>|<script\b[^>]*cdn-cgi\/[^>]*><\/script>/gi, '');

/** Relative files a viewer file refers to. Scripts name theirs relative to the page, not to themselves. */
export function references(path: string, text: string, base: string): string[] {
    const out = new Set<string>();
    const add = (ref: string, from: string) => { const f = inside(ref, from, base); if (f && !/(^|\/)project\.json$/.test(f)) out.add(f); };
    if (/\.html?$/i.test(path)) for (const m of text.matchAll(ATTR)) add(m[1], path);
    // A bare word like "icon.png" in a script is seldom a file: only those in a folder.
    for (const m of text.matchAll(FILE)) if (/\.css$/i.test(path) || m[1].includes('/')) add(m[1], /\.js$/i.test(path) ? '' : path);
    return [...out];
}

/** index.html and everything it leads to. Files named only inside scripts may be missing, the page's own may not. */
export async function viewerFiles(base: string, get: Get): Promise<Map<string, Blob>> {
    const files = new Map<string, Blob>();
    const seen = new Set(['index.html']);
    let level: { path: string; must: boolean }[] = [{ path: 'index.html', must: true }];
    while (level.length) {
        const next: typeof level = [];
        await each(level, async ({ path, must }) => {
            const blob = await get(new URL(encodeURI(path), base).href);
            if (!blob) {
                if (must) throw new Error(`Could not fetch ${path} of this game's viewer.`);
                return;
            }
            if (!TEXT.test(path)) { files.set(path, blob); return; }
            let text = await blob.text();
            if (path === 'index.html') text = withoutHostScripts(text);
            files.set(path, new Blob([text], { type: blob.type }));
            for (const ref of references(path, text, base)) {
                if (seen.has(ref)) continue;
                seen.add(ref);
                next.push({ path: ref, must: path === 'index.html' && /\.(js|css)$/i.test(ref) });
            }
        });
        level = next;
    }
    return files;
}

/** Runs fn over items, a few at a time. */
export async function each<T>(items: T[], fn: (item: T) => Promise<void>, jobs = 6): Promise<void> {
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}
