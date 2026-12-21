// Plan 4.4c2: a game opened by link keeps image paths relative to its own folder. For display in the
// editor they are made absolute against that folder; everything that leaves the editor gets the
// original text back, so saved files stay as the game wrote them.

import { writeLegacyReqs } from '$core/store/format/migrate';

const MEDIA_EXT = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|mp3|ogg|wav|m4a|mp4|webm)(\?[^]*)?(#[^]*)?$/i;
const IMAGE_KEY = /image$/i; // image, backgroundImage, bgImage, rowImage...

function isRelative(s: string): boolean {
    return s !== '' && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(s);
}

function isMediaPath(key: string, s: string): boolean {
    if (!isRelative(s) || /\s/.test(s.trim()) && !MEDIA_EXT.test(s)) return false;
    return MEDIA_EXT.test(s) || IMAGE_KEY.test(key);
}

/** Turns relative media paths in `root` (mutated in place) into absolute URLs against `base`.
 *  Returns absolute -> original for restorePaths. */
export function absolutizePaths(root: unknown, base: string): Map<string, string> {
    const map = new Map<string, string>();
    const walk = (node: any) => {
        if (!node || typeof node !== 'object') return;
        for (const key of Object.keys(node)) {
            const v = node[key];
            if (typeof v === 'string') {
                if (!isMediaPath(Array.isArray(node) ? '' : key, v)) continue;
                let abs: string;
                try { abs = new URL(v, base).href; } catch { continue; }
                if (abs === v) continue;
                map.set(abs, v);
                node[key] = abs;
            } else walk(v);
        }
    };
    walk(root);
    return map;
}

/** Relative media paths in a project (as the game wrote them). */
export function mediaPaths(root: unknown): Set<string> {
    const out = new Set<string>();
    const walk = (node: any) => {
        if (!node || typeof node !== 'object') return;
        for (const key of Object.keys(node)) {
            const v = node[key];
            if (typeof v !== 'string') walk(v);
            else if (isMediaPath(Array.isArray(node) ? '' : key, v)) out.add(v);
        }
    };
    walk(root);
    return out;
}

/** Puts the original relative text back for every string recorded by absolutizePaths
 *  (mutates and returns `root`). No map or an empty one: `root` is untouched. */
export function restorePaths<T>(root: T, map: Map<string, string> | null): T {
    if (!map || map.size === 0) return root;
    const walk = (node: any) => {
        if (!node || typeof node !== 'object') return;
        for (const key of Object.keys(node)) {
            const v = node[key];
            if (typeof v === 'string') { const o = map.get(v); if (o !== undefined) node[key] = o; }
            else walk(v);
        }
    };
    walk(root);
    return root;
}

// The map of the project opened by link (null: a normal project, all save paths are no-ops).
export const compatPaths: { value: Map<string, string> | null } = { value: null };

/** Deep copy of the project for saving/exporting: original paths restored, legacy requirement fields in step. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- like the JSON round trip it replaces
export function exportCopy(data: unknown): any {
    const copy = restorePaths(JSON.parse(JSON.stringify(data)), compatPaths.value);
    writeLegacyReqs(copy);
    return copy;
}
