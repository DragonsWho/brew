// Open a published game by link (cyoa.cafe card or the game's address) and remember which engine it
// ships with, so it can be played on that engine (docs/compat.md, plan 4.4c).
import { removeNulls, AppSchema } from '$core/store/format/schema';
import { initializeApp } from '$core/store/format/load';
import { app } from '$core/store/state/app.svelte';
import { parseLink, cardQuery, detect, type Detected } from './detect';
import { preparePlay } from './play';
import { absolutizePaths, exportCopy, compatPaths } from './paths';
import { newerBaseline, type NewerBaseline } from './newer-fields';
import fieldVersions from './field-versions.json';

export interface CompatSource extends Detected { title: string; link: string; newerBase?: NewerBaseline }

// The game the current project was opened from (null: a normal project).
export const compatSource = $state<{ value: CompatSource | null }>({ value: null });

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
    const v = found.engine?.line === '2' ? found.engine.version : '';
    const rawNewer = v ? newerBaseline(raw, {}, v, fieldVersions).raw : new Set<string>();
    const parsedApp = AppSchema.safeParse(removeNulls(raw));
    if (!parsedApp.success) throw new Error('The project.json of this game could not be read.');
    await initializeApp(parsedApp.data);
    compatPaths.value = absolutizePaths(app, found.base); // display only, see paths.ts
    // newer fields in the game's own file + values right after loading (defaults the loader added)
    const newerBase = v ? { ...newerBaseline({}, exportCopy(app), v, fieldVersions), raw: rawNewer } : undefined;
    compatSource.value = { ...found, title, link, newerBase };
    return compatSource.value;
}

/** Plays the project as it is now in the editor on the game's own viewer, in a new tab. */
export async function playOnOwnEngine(src: CompatSource): Promise<void> {
    const tab = window.open('about:blank', '_blank'); // open now: popup blockers allow only direct clicks
    const data = exportCopy(app);
    if (src.stamp) data.version = src.stamp; // keep the game's own stamp
    const id = Math.abs([...src.base].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
    const url = await preparePlay(id, src.base, JSON.stringify(data));
    if (tab) tab.location.href = url; else window.open(url, '_blank');
}
