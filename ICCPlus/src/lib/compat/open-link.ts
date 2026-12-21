// Open a published game by link (cyoa.cafe card or the game's address) and remember which engine it
// ships with, so it can be played on that engine (docs/compat.md, plan 4.4c).
import { parseLink, cardQuery, detect } from './detect';
import { preparePlay } from './play';
import { mediaPaths } from './paths';
import { each, viewerFiles } from './viewer-files';
import { openCompat, projectToSave, type CompatSource } from './session.svelte';

export async function openFromLink(link: string): Promise<CompatSource> {
    const parsed = parseLink(link);
    if (!parsed) throw new Error('This is not a web link.');
    let base: string, title = '';
    if (parsed.kind === 'card') {
        const r = await fetch(cardQuery(parsed.key));
        const rec = r.ok ? (await r.json()).items?.[0] : null;
        if (!rec) throw new Error('No game with this link in the cyoa.cafe catalog.');
        if (!rec.iframe_url) throw new Error('This card has no playable version (static images only?).');
        base = rec.iframe_url;
        title = rec.title || '';
    } else {
        base = parsed.base;
    }
    const found = await detect(base);
    if (!found.projectUrl) {
        throw new Error(found.engine?.line === '1'
            ? 'This classic ICC game keeps its project inside the viewer script; opening it is not supported yet.'
            : 'No project.json next to this game.');
    }
    const raw = await (await fetch(found.projectUrl)).json();
    return openCompat(raw, { ...found, title, link });
}

// Browsers refuse other sites' files without CORS; cafe hosting allows it.
const get = async (url: string) => {
    try { const r = await fetch(url); return r.ok ? await r.blob() : null; } catch { return null; }
};

/** Everything needed to publish the edited game: its own viewer, its own media, the project. missing: media that
 *  could not be fetched. */
export async function ownViewerPackage(src: CompatSource, project: any): Promise<{ files: Map<string, Blob>; missing: string[] }> {
    const files = await viewerFiles(src.base, get);
    const media = [...mediaPaths(project)].filter((p) => !files.has(p));
    const missing: string[] = [];
    await each(media, async (p) => {
        const blob = await get(new URL(p, src.base).href);
        if (blob) files.set(decodeURIComponent(p.replace(/^\.\//, '').replace(/[?#].*$/, '')), blob); else missing.push(p);
    });
    return { files, missing };
}

/** Plays the project as it is now in the editor on the game's own viewer, in a new tab. */
export async function playOnOwnEngine(src: CompatSource): Promise<void> {
    const tab = window.open('about:blank', '_blank'); // open now: popup blockers allow only direct clicks
    const data = projectToSave();
    const id = Math.abs([...src.base].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
    const url = await preparePlay(id, src.base, JSON.stringify(data));
    if (tab) tab.location.href = url; else window.open(url, '_blank');
}
