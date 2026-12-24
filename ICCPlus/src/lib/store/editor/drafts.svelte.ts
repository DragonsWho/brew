// Drafts: every game the author works on, kept without being asked. One draft a game; its earlier states are in versions.ts.
// They live in this browser; account.svelte.ts sends each of them on to the author's account, if there is one.
import { t } from './words.svelte';
import { app, defaultApp } from '$core/store/state/app.svelte';
import { deleteDB, done, openDB, write } from '$core/store/persist/idb';
import { readProject } from '$core/store/format/read';
import { AppSchema } from '$core/store/format/schema';
import { initializeApp } from '$core/store/format/load';
import { getSelectedObjectId } from '$core/store/text/labels';
import { compatSlot, compatSource, projectForSlot, resumeCompat } from '$lib/compat/session.svelte';
import { readable } from './color';
import { hasOwnTitle, STOCK_TITLE } from '$core/loader/config';
import { plainText } from '$core/store/text/html';
import { rowName } from './labels';
import { treeAtStart, treeNow } from './history.svelte';
import type { Tree } from './tree';
import { beginVisit, dropVersions, keepVersion, oldState } from './versions';
import { isKey } from '$lib/creator/lab/keys.svelte';
import { showSnack } from './ui-misc';

export type Draft = { id: string; name: string; time: number; bytes: number; rows: number; cards: number; colors: string[] };
type Content = { project: Blob; compat?: unknown };

const DB = 'cafeiccDrafts';
let opened: Promise<IDBDatabase> | undefined;
const db = () => opened ??= openDB(DB, { about: undefined, content: undefined }); // two stores: a list needs no projects
const place = {
    list: async (): Promise<Draft[]> => done((await db()).transaction('about').objectStore('about').getAll()),
    async put(draft: Draft, content: Content) {
        await write(await db(), 'content', (to) => to.put(content, draft.id));
        await write(await db(), 'about', (to) => to.put(draft, draft.id));
    },
    get: async (id: string): Promise<Content | undefined> => done((await db()).transaction('content').objectStore('content').get(id)),
    async remove(ids: string[]) {
        for (const store of ['about', 'content']) await write(await db(), store, (to) => ids.forEach((id) => to.delete(id)));
    },
};

export const drafts = $state<{ list: Draft[]; /** When the open game was last kept. */ saved: number; isBusy: boolean; failed: boolean }>({ list: [], saved: 0, isBusy: false, failed: false });
const BEFORE = '/before';
export const readDrafts = async () => { drafts.list = (await place.list()).filter(({ id }) => !id.endsWith(BEFORE)).sort((a, b) => b.time - a.time); };
/** Until there were versions the state before the last visit was a draft of its own: it becomes a version. */
async function takeOldStates() {
    for (const { id, time } of (await place.list()).filter(({ id }) => id.endsWith(BEFORE))) {
        const content = await place.get(id);
        if (content) await oldState(id.slice(0, -BEFORE.length), content, time);
        await place.remove([id]);
    }
}

/** What the author would call this game. */
export const gameName = () => hasOwnTitle(app.viewerConfig?.title) ? app.viewerConfig.title : app.rows.length ? rowName(app.rows[0]) : t('Untitled');
/** The name on the tab of the browser: the author's own, else the first heading of the game. */
export const tabTitle = () => hasOwnTitle(app.viewerConfig?.title) ? app.viewerConfig.title.trim() : plainText(app.rows[0]?.title ?? '').trim() || STOCK_TITLE;

/** Page, card and a title that can be read on it, whatever pictures stand between them in the game. */
function colorsOf() {
    const s = app.styling, page = String(s.backgroundColor), card = s.objectBgColorIsOn ? String(s.objectBgColor) : page;
    return [page, card, readable(String(s.objectTitleColor), [card])];
}

export function ago(time: number, now = Date.now()) {
    const minutes = Math.floor((Math.max(now, time) - time) / 60000);
    if (minutes < 1) return t('just now');
    if (minutes < 60) return t('{} min ago', minutes);
    if (minutes < 60 * 24) return t('{} h ago', Math.floor(minutes / 60));
    return new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const DEMO = 'demo';
/** A game with its own engine is known by its address: its file gets nothing it did not have. */
export const gameId = () => compatSource.value ? `at ${compatSource.value.base}` : app.editorGameId ?? '';
let visited = ''; // the game that has been kept since it was opened
/** The next save begins another visit: what is kept of the game now stays among its versions. */
export const newVisit = () => { visited = ''; };
export const draftHooks: { onKept?: (draft: Draft, project: Blob, isAsked: boolean) => void } = {};
let queue: Promise<unknown> = Promise.resolve();
let seen: { game: string; tree: Tree } | undefined; // the open game as it was last kept, or as it began
/** Has the author changed something that is not kept yet? Playing changes nothing. */
function isChanged() {
    const tree = treeNow();
    return !!tree && app.rows.length > 0 && gameId() !== DEMO && tree !== (seen?.game === gameId() ? seen.tree : treeAtStart());
}
const about = (id: string, time: number, bytes: number): Draft => ({ id, name: gameName(), time, bytes, rows: app.rows.length, cards: app.rows.reduce((n, row) => n + row.objects.length, 0), colors: colorsOf() });
const newId = () => crypto.randomUUID?.() ?? `${Date.now()}`;
/** Keeps the open game. The demo becomes a game of its own only when asked. `isAsked`: by the author, not by the clock. `isQuick`: only the
 *  draft itself, a moment after a change; its version and the account wait for the clock. */
export const keepDraft = (isAsked = false, isQuick = false) => queue = queue.then(async () => {
    if (!app.rows.length) return;
    drafts.isBusy = !isQuick;
    try {
        if (!gameId() || gameId() === DEMO) app.editorGameId = newId();
        const id = gameId(), tree = treeNow();
        app.activated = getSelectedObjectId().split(',');
        const now = projectForSlot(), compat = compatSlot(), project = new Blob([JSON.stringify(now)], { type: 'application/json' });
        const old = visited === id ? undefined : drafts.list.find((draft) => draft.id === id);
        if (old) await beginVisit(id, old.time, () => place.get(id));
        visited = id;
        const time = Date.now();
        const draft = about(id, time, project.size);
        await place.put(draft, { project, compat });
        drafts.saved = time;
        drafts.failed = false;
        seen = { game: id, tree };
        dropRescue(id);
        await readDrafts();
        if (isQuick) return;
        draftHooks.onKept?.(draft, project, isAsked);
        await keepVersion(id, now, compat, time, isAsked);
    } catch (error) {
        drafts.failed = true;
        console.error(error);
    } finally {
        drafts.isBusy = false;
    }
});
/** Before another game takes its place. The demo is not worth it. False: it could not be kept. */
export async function keepOpenGame() {
    if (!app.rows.length || gameId() === DEMO) return true;
    await keepDraft();
    return !drafts.failed;
}
/** An empty project in the place of the open one, which stays among the drafts. */
export async function beginAnew() {
    if (!await keepOpenGame()) return false;
    await initializeApp(AppSchema.parse(JSON.parse(JSON.stringify(defaultApp))));
    drafts.saved = 0;
    newVisit();
    return true;
}
export async function openDraft(id: string): Promise<true> {
    const content = await place.get(id);
    if (!content) throw new Error(t('This draft is gone.'));
    const project = JSON.parse(await content.project.text());
    if (content.compat) await resumeCompat(project, content.compat as never);
    else await initializeApp(readProject(project).project);
    drafts.saved = drafts.list.find((draft) => draft.id === id)?.time ?? 0;
    newVisit();
    return true;
}
export async function removeDraft(id: string) {
    await place.remove([id]);
    await dropVersions(id);
    await readDrafts();
}
/** Its versions stay. */
export async function forgetDraft(id: string) {
    await place.remove([id]);
    await readDrafts();
}
export const readDraft = async (id: string) => (await place.get(id))?.project;
/** For tests. */
export const forgetDrafts = async () => { (await db()).close(); opened = undefined; await deleteDB(DB); drafts.list = []; };

// ---- the last moment: a page that is closed has no time to write into the database, only into this ----
const RESCUE = 'brew-rescue ';
const dropRescue = (id: string) => { try { localStorage.removeItem(RESCUE + id); } catch { /* no storage */ } };
/** Is all of the open game safe, whatever happens to the page now? */
export function saveOnLeaving(): boolean {
    if (!isChanged()) return true;
    if (compatSource.value) return false;
    try {
        if (!gameId()) app.editorGameId = newId();
        app.activated = getSelectedObjectId().split(',');
        const project = JSON.stringify(projectForSlot());
        localStorage.setItem(RESCUE + gameId(), JSON.stringify({ draft: about(gameId(), Date.now(), project.length), project }));
        return true;
    } catch { return false; } // larger than the few megabytes there are
}
/** What the last page has left there becomes the draft; the draft from before it stays among the versions. */
async function takeRescued() {
    for (const key of Object.keys(localStorage).filter((key) => key.startsWith(RESCUE))) {
        const { draft, project } = JSON.parse(localStorage[key]) as { draft: Draft; project: string };
        const old = (await place.list()).find(({ id }) => id === draft.id);
        if (!old || old.time < draft.time) {
            const content = old && await place.get(old.id);
            if (content) await oldState(old.id, content, old.time);
            await place.put(draft, { project: new Blob([project], { type: 'application/json' }) });
        }
        localStorage.removeItem(key);
    }
}

const MINUTE = 60000;
/** Keeps the game while the author works on it: the draft a moment after a change, with a version of its own each minute (a very large one
 *  more seldom), and when the page is left. Returns how to stop. */
export function watchDrafts() {
    void takeRescued().catch(console.error).then(readDrafts).then(takeOldStates).catch((error) => { drafts.failed = true; console.error(error); });
    let isTouched = false, last = Date.now();
    let quick = 0, since = 0;
    const soon = () => {
        const isLarge = size() > 8e6;
        since ||= Date.now();
        clearTimeout(quick);
        quick = window.setTimeout(() => {
            since = 0;
            if (isChanged()) void keepDraft(false, true);
        }, Date.now() - since > 10000 ? 0 : isLarge ? 20000 : 1500);
    };
    const touch = (e: Event) => {
        if (!e.isTrusted) return;
        isTouched = true;
        soon();
    };
    const keep = () => {
        if (!isTouched || !app.rows.length || gameId() === DEMO || drafts.isBusy) return;
        isTouched = false;
        last = Date.now();
        void keepDraft();
    };
    const size = () => drafts.list.find((draft) => draft.id === gameId())?.bytes ?? 0;
    const timer = setInterval(() => { if (Date.now() - last >= (size() > 8e6 ? 5 : 1) * MINUTE) keep(); }, MINUTE / 4);
    const save = (e: KeyboardEvent) => {
        if (!isKey(e, 'save')) return;
        e.preventDefault();
        isTouched = false;
        void keepDraft(true).then(() => showSnack(drafts.failed ? t('There is no room in this browser. Save the project file.') : t('Kept in this browser.')));
    };
    addEventListener('keydown', save);
    const leave = () => {
        if (document.visibilityState !== 'hidden') return;
        saveOnLeaving();
        keep();
    };
    for (const type of ['pointerup', 'keyup', 'drop']) addEventListener(type, touch, true);
    document.addEventListener('visibilitychange', leave);
    return () => {
        clearInterval(timer);
        clearTimeout(quick);
        removeEventListener('keydown', save);
        for (const type of ['pointerup', 'keyup', 'drop']) removeEventListener(type, touch, true);
        document.removeEventListener('visibilitychange', leave);
    };
}
