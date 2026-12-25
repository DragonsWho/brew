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
import { firstPicture, small } from './small-picture';
import { isKey } from '$lib/creator/lab/keys.svelte';
import { showSnack } from './ui-misc';

/** `note`: what the author says about this one, to tell it from others of the same name. `thumb`: the first picture, small; '' if there is none. */
/** `of`: the game it is a copy of (families.ts). */
export type Draft = { id: string; name: string; note?: string; of?: string; time: number; bytes: number; rows: number; cards: number; colors: string[]; thumb?: string };
type Content = { project: Blob; compat?: unknown };
/** A game its author has deleted: it is out of the lists at once, but can be brought back until `until`. `rev`: its state in the account, to be
 *  deleted there, too. `isGone`: nothing is left of it here, only the account does not know yet. */
export type Leaving = { draft: Draft; until: number; rev?: number; isGone?: boolean };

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

export const drafts = $state<{ list: Draft[]; /** When the open game was last kept. */ saved: number; isBusy: boolean; failed: boolean; /** An earlier state of the game `from`, opened as a copy: it becomes a draft only when something is changed in it. */ passing?: { id: string; from: string }; /** Deleted a moment ago, see below. */ leaving: Leaving[] }>({ list: [], saved: 0, isBusy: false, failed: false, leaving: [] });
const BEFORE = '/before';
export const readDrafts = async () => { drafts.list = (await place.list()).filter(({ id }) => !id.endsWith(BEFORE) && !isLeaving(id)).sort((a, b) => b.time - a.time); };
/** Until there were versions the state before the last visit was a draft of its own: it becomes a version. */
async function takeOldStates() {
    for (const { id, time } of (await place.list()).filter(({ id }) => id.endsWith(BEFORE))) {
        const content = await place.get(id);
        if (content) await oldState(id.slice(0, -BEFORE.length), content, time);
        await place.remove([id]);
    }
}

/** What the author would call this game. */
export const gameName = () => hasOwnTitle(app.viewerConfig?.title) ? app.viewerConfig.title.trim() : app.rows.length && rowName(app.rows[0]) !== t('Untitled row') ? rowName(app.rows[0]) : t('Untitled');
/** Nothing typed: the first heading names the game again. */
export const nameGame = (name: string) => { app.viewerConfig.title = name.trim() ? name : STOCK_TITLE; };
export const gameNote = () => app.editorGameNote ?? '';
export function noteGame(note: string) {
    if (note.trim()) app.editorGameNote = note;
    else delete app.editorGameNote;
}
/** With its note, where there is one line for both. */
export const fullName = ({ name, note }: Pick<Draft, 'name' | 'note'>) => note?.trim() ? `${name} – ${note.trim()}` : name;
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
/** `from`: the game whose earlier state is open now. */
export const lookOnly = (from: string) => { drafts.passing = { id: gameId(), from }; };
const isPassing = () => drafts.passing?.id === gameId() && !isChanged();
export const draftHooks: { onKept?: (draft: Draft, project: Blob, isAsked: boolean) => void; /** Some of `drafts.leaving` are gone here. */ onGone?: () => void } = {};
let queue: Promise<unknown> = Promise.resolve();
/** One after another; what fails does not stop the next. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
    const turn = queue.then(work);
    queue = turn.catch(() => {});
    return turn;
}
let owed = ''; // the game whose last save was a quick one: its version and the account have not heard of it
let seen: { game: string; tree: Tree } | undefined; // the open game as it was last kept, or as it began
/** Has the author changed something that is not kept yet? Playing changes nothing. */
function isChanged() {
    const tree = treeNow();
    return !!tree && app.rows.length > 0 && gameId() !== DEMO && tree !== (seen?.game === gameId() ? seen.tree : treeAtStart());
}
let pictured: { src: string; thumb: string } | undefined;
const thumbNow = () => { const src = firstPicture(app); return !src ? '' : pictured?.src === src ? pictured.thumb : undefined; };
/** A save does not wait for the small picture: it comes after it. */
async function takeThumb() {
    const src = firstPicture(app), id = gameId();
    if (!src || pictured?.src === src) return;
    const thumb = await small(src);
    if (gameId() !== id) return;
    pictured = { src, thumb };
    await setThumb(id, thumb);
}
const setThumb = (id: string, thumb: string) => inTurn(async () => {
    const draft = drafts.list.find((one) => one.id === id);
    if (!draft || draft.thumb === thumb) return;
    await write(await db(), 'about', (to) => to.put({ ...$state.snapshot(draft), thumb }, id));
    draft.thumb = thumb;
}).catch(console.error);
/** Those kept before there were small pictures get theirs, one after another. */
async function takeThumbs() {
    for (const { id, bytes } of drafts.list.filter(({ thumb }) => thumb === undefined)) {
        if (bytes > 3e7) continue;
        const project = await readDraft(id), src = project && firstPicture(JSON.parse(await project.text()));
        await setThumb(id, src ? await small(src) : '');
    }
}
/** What the lists show of the open game. */
export const openGameLook = (): Pick<Draft, 'name' | 'note' | 'of' | 'colors' | 'thumb'> => ({ name: gameName(), note: gameNote(), of: app.editorGameOf, colors: colorsOf(), thumb: thumbNow() ?? drafts.list.find(({ id }) => id === gameId())?.thumb });
const about = (id: string, time: number, bytes: number): Draft => ({ id, ...openGameLook(), time, bytes, rows: app.rows.length, cards: app.rows.reduce((n, row) => n + row.objects.length, 0) });
const newId = () => crypto.randomUUID?.() ?? `${Date.now()}`;
/** Keeps the open game. The demo becomes a game of its own only when asked. `isAsked`: by the author, not by the clock. `isQuick`: only the
 *  draft itself, a moment after a change; its version and the account wait for the clock. */
export const keepDraft = (isAsked = false, isQuick = false) => queue = queue.then(async () => {
    if (!app.rows.length || !isAsked && isPassing()) return;
    drafts.isBusy = !isQuick;
    try {
        if (!gameId() || gameId() === DEMO) app.editorGameId = newId();
        const id = gameId(), tree = treeNow(), isNew = isChanged();
        app.activated = getSelectedObjectId().split(',');
        const now = projectForSlot(), compat = compatSlot(), project = new Blob([JSON.stringify(now)], { type: 'application/json' });
        const old = visited === id ? undefined : drafts.list.find((draft) => draft.id === id);
        if (old) await beginVisit(id, old.time, () => place.get(id));
        visited = id;
        // Who only plays has changed nothing: the game keeps its time and its place in the list.
        const kept = drafts.list.find((draft) => draft.id === id), time = !isAsked && kept && !isNew ? kept.time : Date.now();
        const draft = about(id, time, project.size);
        await place.put(draft, { project, compat });
        drafts.saved = Date.now();
        drafts.failed = false;
        if (drafts.passing?.id === id) drafts.passing = undefined;
        seen = { game: id, tree };
        dropRescue(id);
        await readDrafts();
        void takeThumb();
        owed = isQuick ? id : '';
        if (isQuick) return;
        draftHooks.onKept?.(draft, project, isAsked);
        await keepVersion(id, now, compat, Date.now(), isAsked);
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
    await queue;
    if (!isChanged() && !drafts.failed && owed !== gameId() && (isPassing() || drafts.list.some(({ id }) => id === gameId()))) return true; // it is there as it is
    await keepDraft();
    return !drafts.failed;
}
/** An empty project in the place of the open one, which stays among the drafts. */
export async function beginAnew() {
    if (!await keepOpenGame()) return false;
    await closeGame();
    return true;
}
/** What is open is not kept first. */
export async function closeGame() {
    await initializeApp(AppSchema.parse(JSON.parse(JSON.stringify(defaultApp))));
    drafts.saved = 0;
    newVisit();
}
/** The open game as it is now, once more among the drafts under its own note. The work goes on in the open one: that is the published one. */
export const putAside = (note: string) => inTurn(async () => {
    app.activated = getSelectedObjectId().split(',');
    const id = newId(), project = projectForSlot();
    project.editorGameId = id;
    project.editorGameOf = app.editorGameOf ?? gameId();
    if (note.trim()) project.editorGameNote = note.trim();
    else delete project.editorGameNote;
    const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
    await place.put({ ...about(id, Date.now(), blob.size), note: note.trim(), of: project.editorGameOf }, { project: blob });
    await readDrafts();
});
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
export const removeDraft = (id: string) => inTurn(async () => {
    dropRescue(id);
    await place.remove([id]);
    await dropVersions(id);
    await readDrafts();
});

// ---- deleted, and brought back: written down, so that a page closed meanwhile finishes it the next time ----
const LEAVING = 'brew-deleted';
export const LEAVE = 10000;
const readLeaving = (): Leaving[] => { try { return JSON.parse(localStorage.getItem(LEAVING) ?? '[]'); } catch { return []; } };
function writeLeaving(list: Leaving[]) {
    drafts.leaving = list;
    try { localStorage.setItem(LEAVING, JSON.stringify(list)); } catch { /* then only this page knows */ }
}
const isLeaving = (id: string) => drafts.leaving.some(({ draft }) => draft.id === id);
/** `rev`: also from the account. */
export async function letGo(draft: Draft, rev?: number) {
    await queue; // a save that is on its way
    writeLeaving([...drafts.leaving.filter((one) => one.draft.id !== draft.id), { draft: $state.snapshot(draft), until: Date.now() + LEAVE, rev }]);
    await readDrafts();
    setTimeout(finishLeaving, LEAVE);
}
export async function bringBack(id: string) {
    writeLeaving(drafts.leaving.filter(({ draft }) => draft.id !== id));
    await readDrafts();
}
/** The account does not have it any more. */
export const forgetLeaving = (id: string) => writeLeaving(readLeaving().filter(({ draft }) => draft.id !== id));
async function finishLeaving() {
    drafts.leaving = readLeaving(); // another tab may have brought it back
    for (const { draft, until, isGone } of [...drafts.leaving]) {
        if (isGone || until > Date.now()) continue;
        await removeDraft(draft.id);
        writeLeaving(readLeaving().flatMap((one) => one.draft.id !== draft.id ? [one] : one.rev === undefined ? [] : [{ ...one, isGone: true }]));
    }
    if (drafts.leaving.some(({ isGone }) => isGone)) draftHooks.onGone?.();
}
/** What was deleted on a page that is closed by now. */
async function takeLeaving() {
    await finishLeaving();
    for (const { until, isGone } of drafts.leaving) if (!isGone) setTimeout(finishLeaving, Math.max(0, until - Date.now()));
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
    drafts.leaving = readLeaving();
    void takeRescued().catch(console.error).then(takeLeaving).catch(console.error).then(readDrafts).then(takeOldStates).catch((error) => { drafts.failed = true; console.error(error); }).then(takeThumbs).catch(console.error);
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
        if (!isTouched || !app.rows.length || gameId() === DEMO || drafts.isBusy || isPassing()) return;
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
