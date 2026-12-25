// Earlier states of a game, in this browser (docs/history.md). Every save of the draft leaves one. It is stored in parts under the hash
// of what is in them: each row, each picture, and the rest of the project. So a version weighs what has changed since the one
// before, and any of them can go without touching the others. The older, the fewer are kept.
import { app } from '$core/store/state/app.svelte';
import { done, openDB, write } from '$core/store/persist/idb';
import { readProject } from '$core/store/format/read';
import { initializeApp } from '$core/store/format/load';
import { resumeCompat } from '$lib/compat/session.svelte';
import { treeAtStart, treeNow } from './history.svelte';
import { filesIn, hashOf, takeOut, unpack, unzip, zip } from './pack';
import type { Tree } from './tree';
import { tell } from './what-changed';

/** `head`: the project without its rows. `isVisit`: what the visit before this one left. `isMine`: saved by the author's hand. */
export type Version = { time: number; what: string; head: string; rows: string[]; pics: string[]; compat?: string; isVisit?: boolean; isMine?: boolean };
/** `sizes`: every part there is, with its weight. */
type Kept = { versions: Version[]; sizes: Record<string, number> };

const HOUR = 3600e3, DAY = 24 * HOUR;
const HEAVIEST = 100e6; // a game, without what its newest version needs
/** Saves by hand have places of their own; closer than this they count as one, Ctrl+S is a habit. */
const MINE_STEP = HOUR / 6, MINE = 30;
/** All of the last hour, then the last one of each hour, day and week, and the saves by hand. Newest first, like the list. */
export function thin<V extends { time: number; isVisit?: boolean; isMine?: boolean }>(versions: V[], now: number, weeks = 26): V[] {
    const seen = new Set<string>(), mine = new Set<number>();
    return versions.filter((version) => {
        const { time } = version, age = now - time, [name, size] = age < DAY ? ['hour', HOUR] : age < 14 * DAY ? ['day', DAY] : ['week', 7 * DAY];
        const step = Math.floor(time / MINE_STEP), isMine = !!version.isMine && mine.size < MINE && !mine.has(step);
        if (isMine) mine.add(step);
        if (age < HOUR || version.isVisit) return true;
        const place = `${name} ${Math.floor(time / size)}`, isFirst = age <= weeks * 7 * DAY && !seen.has(place);
        seen.add(place);
        return isFirst || isMine;
    });
}
const partsOf = ({ head, rows, pics, compat }: Version) => [head, ...rows, ...pics, ...(compat ? [compat] : [])];
/** The oldest go until the rest is light enough. */
function lighter({ versions, sizes }: Kept, most: number) {
    const used = new Set(versions[0] ? partsOf(versions[0]) : []);
    let sum = 0, n = 1;
    for (; n < versions.length; n++) {
        for (const part of partsOf(versions[n])) if (!used.has(part)) { used.add(part); sum += sizes[part] ?? 0; }
        if (sum > most) break;
    }
    return versions.slice(0, n);
}

const DB = 'cafeiccVersions';
let opened: Promise<IDBDatabase> | undefined;
const db = () => opened ??= openDB(DB, { lists: undefined, parts: undefined });
const read = async (game: string): Promise<Kept> => await done((await db()).transaction('lists').objectStore('lists').get(game)) ?? { versions: [], sizes: {} };
const keyOf = (game: string, part: string) => `${game}|${part}`;
const all = (game: string) => IDBKeyRange.bound(`${game}|`, `${game}|\uffff`);

export const versionsOf = async (game: string) => (await read(game)).versions;
export async function dropVersions(game: string) {
    await write(await db(), 'lists', (to) => to.delete(game));
    await write(await db(), 'parts', (to) => to.delete(all(game)));
}

let known: { game: string; hashes: Map<string, string> } | undefined; // the files of the open game, not read again with every save
/** Changes `project`. */
async function put(game: string, project: any, compat: unknown, about: Pick<Version, 'time' | 'what' | 'isVisit' | 'isMine'>, tree?: Tree) {
    const kept = await read(game), fresh = new Map<string, Blob>();
    const { files, hashes } = await takeOut(project, known?.game === game ? known.hashes : undefined);
    if (tree) {
        // The same text as in the open game, not a second copy of it.
        const live = new Map([...filesIn(tree)].map((url) => [url, url]));
        known = { game, hashes: new Map([...hashes].map(([url, hash]) => [live.get(url) ?? url, hash])) };
    }
    async function part(text: string) {
        const hash = await hashOf(new TextEncoder().encode(text));
        if (!(hash in kept.sizes) && !fresh.has(hash)) fresh.set(hash, await zip(text));
        return hash;
    }
    for (const [hash, file] of files) if (!(hash in kept.sizes)) fresh.set(hash, file);
    const { rows, ...rest } = project, version: Version = { ...about, head: await part(JSON.stringify(rest)), rows: [], pics: [...new Set(hashes.values())] };
    for (const row of rows) version.rows.push(await part(JSON.stringify(row)));
    if (compat) version.compat = await part(JSON.stringify(compat));
    const last = kept.versions[0];
    if (last && last.head === version.head && same(last.rows, version.rows)) {
        if (!about.isMine || last.isMine) return;
        last.isMine = true;
        return void await write(await db(), 'lists', (to) => to.put(kept, game));
    }

    for (const [hash, blob] of fresh) kept.sizes[hash] = blob.size;
    kept.versions = [version, ...kept.versions].sort((a, b) => b.time - a.time);
    const save = async (most: number) => {
        const versions = lighter({ versions: thin(kept.versions, Date.now()), sizes: kept.sizes }, most), used = new Set(versions.flatMap(partsOf));
        await write(await db(), 'parts', (to) => { for (const [hash, blob] of fresh) if (used.has(hash)) to.put(blob, keyOf(game, hash)); });
        await store(game, versions, kept.sizes, used);
    };
    try { await save(HEAVIEST); } catch {
        // The browser is full: half as many.
        const versions = kept.versions.slice(1, Math.ceil(kept.versions.length / 2));
        await store(game, versions, kept.sizes, new Set(versions.flatMap(partsOf)));
        kept.versions = [version, ...versions];
        await save(HEAVIEST / 4);
    }
}
async function store(game: string, versions: Version[], sizes: Kept['sizes'], used: Set<string>) {
    await write(await db(), 'lists', (to) => to.put({ versions, sizes: Object.fromEntries(Object.entries(sizes).filter(([hash]) => used.has(hash))) } satisfies Kept, game));
    const keys = await done((await db()).transaction('parts').objectStore('parts').getAllKeys(all(game))) as string[];
    const gone = keys.filter((key) => !used.has(key.slice(game.length + 1)));
    if (gone.length) await write(await db(), 'parts', (to) => gone.forEach((key) => to.delete(key)));
}
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

let last: { game: string; tree: Tree } | undefined; // the last version of this visit
/** With every save of the draft. `project` is changed. Never a reason for the save itself to fail. */
export async function keepVersion(game: string, project: any, compat: unknown, time: number, isMine = false) {
    try {
        const tree = treeNow(), was = last?.game === game ? last.tree : treeAtStart();
        if (last?.game === game && tree && tree === last.tree && !isMine) return; // only played
        const what = tree && was ? tree === was ? 'as it was opened' : tell(was, tree, 2) : '';
        await put(game, project, compat, { time, what, ...(isMine && { isMine }) }, tree);
        last = { game, tree };
    } catch (error) { console.warn('versions:', error); }
}
/** For the account, which keeps the last state of an hour: what has changed since the hour before. */
let hour: { game: string; at: number; from: Tree; last: Tree } | undefined;
export function toldThisHour(game: string, time: number): string {
    const tree = treeNow(), at = Math.floor(time / HOUR);
    if (hour?.game !== game) hour = { game, at, from: treeAtStart(), last: tree };
    else if (hour.at !== at) hour = { game, at, from: hour.last, last: tree };
    hour.last = tree;
    return tree && hour.from && tree !== hour.from ? tell(hour.from, tree, 2) : '';
}
type Content = { project: Blob; compat?: unknown };
/** A state from before there were versions. */
export async function oldState(game: string, { project, compat }: Content, time: number) {
    try { await put(game, JSON.parse(await project.text()), compat, { time, what: '' }); } catch (error) { console.warn('versions:', error); }
}
/** The first save after a game was opened: what the visit before has left is not thinned out. `left`: the draft it has left. */
export async function beginVisit(game: string, time: number, left: () => Promise<Content | undefined>) {
    last = undefined;
    try {
        let kept = await read(game);
        if (!kept.versions.length) {
            const content = await left();
            if (content) await oldState(game, content, time);
            kept = await read(game);
        }
        const versions = kept.versions.map(({ isVisit: _, ...version }, i): Version => i ? version : { ...version, isVisit: true });
        await write(await db(), 'lists', (to) => to.put({ ...kept, versions }, game));
    } catch (error) { console.warn('versions:', error); }
}

/** Opens an earlier state as a game of its own: the one it is from stays as it is. A game with its own engine is known by its address:
 *  there it takes the place, and what was there is a version. */
export async function openVersion(game: string, { head, rows, compat }: Version): Promise<true> {
    const store = (await db()).transaction('parts').objectStore('parts');
    const blobs = await Promise.all([head, ...rows, ...(compat ? [compat] : [])].map((part) => done<Blob | undefined>(store.get(keyOf(game, part)))));
    if (blobs.some((blob) => !blob)) throw new Error('This version is gone.');
    const texts = await Promise.all(blobs.map((blob) => unzip(blob!)));
    const [first, ...others] = texts, doc = `${first.slice(0, -1)}${first.length > 2 ? ',' : ''}"rows":[${others.slice(0, rows.length).join(',')}]}`;
    const { project } = await unpack(doc, async (hashes) => {
        const from = (await db()).transaction('parts').objectStore('parts');
        const files = await Promise.all(hashes.map((hash) => done<Blob | undefined>(from.get(keyOf(game, hash)))));
        return new Map(await Promise.all(files.flatMap((file, i) => file ? [file.arrayBuffer().then((data) => [hashes[i], new Uint8Array(data)] as const)] : [])));
    });
    if (compat) await resumeCompat(project, JSON.parse(others.at(-1)!));
    else {
        await initializeApp(readProject(project).project);
        app.editorGameOf ??= game;
        app.editorGameId = crypto.randomUUID();
    }
    return true;
}
