// Drafts: every game the author works on, kept without being asked. One draft a game and the state the last visit left behind.
// Today in this browser. A place (`Place`) only lists, puts, gives and removes; the author's account on cyoa.cafe is to be another one
// (what it needs: wiki, cafeicc-cloud-saves).
import { app } from '$core/store/state/app.svelte';
import { deleteDB, done, openDB, write } from '$core/store/persist/idb';
import { AppSchema, removeNulls } from '$core/store/format/schema';
import { initializeApp } from '$core/store/format/load';
import { getSelectedObjectId } from '$core/store/text/labels';
import { compatSlot, compatSource, projectForSlot, resumeCompat } from '$lib/compat/session.svelte';
import { readable } from './color';
import { rowName } from './labels';
import { showSnack } from './ui-misc';

/** `id`: the game, or the game and "/before". */
export type Draft = { id: string; name: string; time: number; bytes: number; rows: number; cards: number; colors: string[] };
type Content = { project: Blob; compat?: unknown };
export type Place = {
    list(): Promise<Draft[]>;
    put(draft: Draft, content: Content): Promise<void>;
    get(id: string): Promise<Content | undefined>;
    remove(ids: string[]): Promise<void>;
    /** The draft under another id. */
    move(from: string, to: string): Promise<void>;
};

const DB = 'cafeiccDrafts';
let opened: Promise<IDBDatabase> | undefined;
const db = () => opened ??= openDB(DB, { about: undefined, content: undefined }); // two stores: a list needs no projects
export const browser: Place = {
    list: async () => done((await db()).transaction('about').objectStore('about').getAll()),
    async put(draft, content) {
        await write(await db(), 'content', (to) => to.put(content, draft.id));
        await write(await db(), 'about', (to) => to.put(draft, draft.id));
    },
    get: async (id) => done((await db()).transaction('content').objectStore('content').get(id)),
    async remove(ids) {
        for (const store of ['about', 'content']) await write(await db(), store, (to) => ids.forEach((id) => to.delete(id)));
    },
    async move(from, to) {
        const about = await done<Draft | undefined>((await db()).transaction('about').objectStore('about').get(from)), content = await this.get(from);
        if (about && content) await this.put({ ...about, id: to }, content);
    },
};
const place = browser;

export const drafts = $state<{ list: Draft[]; /** When the open game was last kept. */ saved: number; isBusy: boolean; failed: boolean }>({ list: [], saved: 0, isBusy: false, failed: false });
const BEFORE = '/before';
export const isBefore = ({ id }: Draft) => id.endsWith(BEFORE);
const refresh = async () => { drafts.list = (await place.list()).sort((a, b) => b.time - a.time); };

const STOCK_TITLE = 'CYOA Plus 2';
/** What the author would call this game. */
export const gameName = () => app.viewerConfig?.title && app.viewerConfig.title !== STOCK_TITLE ? app.viewerConfig.title : app.rows.length ? rowName(app.rows[0]) : 'Untitled';

/** Page, card and a title that can be read on it, whatever pictures stand between them in the game. */
function colorsOf() {
    const s = app.styling, page = String(s.backgroundColor), card = s.objectBgColorIsOn ? String(s.objectBgColor) : page;
    return [page, card, readable(String(s.objectTitleColor), [card])];
}

export const DEMO = 'demo';
/** A game with its own engine is known by its address: its file gets nothing it did not have. */
export const gameId = () => compatSource.value ? `at ${compatSource.value.base}` : app.editorGameId ?? '';
let keptBefore = ''; // the game whose last visit is already kept
let queue: Promise<unknown> = Promise.resolve();
/** Keeps the open game. The demo becomes a game of its own only when asked. */
export const keepDraft = () => queue = queue.then(async () => {
    if (!app.rows.length) return;
    drafts.isBusy = true;
    try {
        if (!gameId() || gameId() === DEMO) app.editorGameId = crypto.randomUUID?.() ?? `${Date.now()}`;
        const id = gameId();
        app.activated = getSelectedObjectId().split(',');
        const project = new Blob([JSON.stringify(projectForSlot())], { type: 'application/json' });
        if (keptBefore !== id && drafts.list.some((draft) => draft.id === id)) await place.move(id, id + BEFORE);
        keptBefore = id;
        const time = Date.now();
        await place.put({ id, name: gameName(), time, bytes: project.size, rows: app.rows.length, cards: app.rows.reduce((n, row) => n + row.objects.length, 0),
            colors: colorsOf() }, { project, compat: compatSlot() });
        drafts.saved = time;
        drafts.failed = false;
        await refresh();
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
export async function openDraft(id: string): Promise<true> {
    const content = await place.get(id);
    if (!content) throw new Error('This draft is gone.');
    const project = JSON.parse(await content.project.text());
    if (content.compat) await resumeCompat(project, content.compat as never);
    else await initializeApp(AppSchema.parse(removeNulls(project)));
    drafts.saved = drafts.list.find((draft) => draft.id === id)?.time ?? 0;
    // Opened again on purpose: what was the newest is now what stood before.
    if (isBefore({ id } as Draft)) keptBefore = '';
    return true;
}
export async function removeDraft(id: string) {
    await place.remove([id, id + BEFORE]);
    await refresh();
}
/** For tests. */
export const forgetDrafts = async () => { (await db()).close(); opened = undefined; await deleteDB(DB); drafts.list = []; };

const MINUTE = 60000;
/** Keeps the game while the author works on it: a minute after a change, every five minutes for a very large one, and when the page
 *  is left. Returns how to stop. */
export function watchDrafts() {
    void refresh().catch((error) => { drafts.failed = true; console.error(error); });
    let isTouched = false, last = Date.now();
    const touch = (e: Event) => { if (e.isTrusted) isTouched = true; };
    const keep = () => {
        if (!isTouched || !app.rows.length || gameId() === DEMO || drafts.isBusy) return;
        isTouched = false;
        last = Date.now();
        void keepDraft();
    };
    const size = () => drafts.list.find((draft) => draft.id === gameId())?.bytes ?? 0;
    const timer = setInterval(() => { if (Date.now() - last >= (size() > 8e6 ? 5 : 1) * MINUTE) keep(); }, MINUTE / 4);
    const save = (e: KeyboardEvent) => {
        if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== 'KeyS') return;
        e.preventDefault();
        isTouched = false;
        void keepDraft().then(() => showSnack(drafts.failed ? 'There is no room in this browser. Save the project file.' : 'Kept in this browser.'));
    };
    addEventListener('keydown', save);
    const leave = () => { if (document.visibilityState === 'hidden') keep(); };
    for (const type of ['pointerup', 'keyup', 'drop']) addEventListener(type, touch, true);
    document.addEventListener('visibilitychange', leave);
    return () => {
        clearInterval(timer);
        removeEventListener('keydown', save);
        for (const type of ['pointerup', 'keyup', 'drop']) removeEventListener(type, touch, true);
        document.removeEventListener('visibilitychange', leave);
    };
}
