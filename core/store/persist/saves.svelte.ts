// Save slots of this browser: builds of the player here, projects of the author in the editor's project-slots.ts.
// All pages of a site share the database, so a slot's key starts with the path of its page.
import { type SaveSlot } from '../types';
import { app } from '../state/app.svelte';
import { snackbarVariables } from '../state/ui.svelte';
import { delay } from '../util/async';
import { exactCode } from '../engine/exact-build';
import { deleteDB, done, entries, openDB, write } from './idb';

export const SLOTS = 99;

const emptySlot = (i: number): SaveSlot => ({ stored: false, name: `Slot ${i + 1}`, time: '', app: '' });
const emptySlots = () => Array.from({ length: SLOTS }, (_, i) => emptySlot(i));

function say(text: string) {
    snackbarVariables.labelText = text;
    snackbarVariables.isOpen = true;
}

// ICC and ICC Plus 1 keep their builds in `cyoaDB` version 1 by title, and may still run on this site.
const OLD_DB = 'cyoaDB';
const OLD_STORES = { buildStore: { keyPath: 'title' } };
/** Builds of an old engine on the same site: only the titles, see loadOldBuild. */
export const oldSaveSlots = $state<SaveSlot[]>(emptySlots());

/** The first ICC Plus 2 took `cyoaDB` over with a higher version, which locks the old engines out: its slots move to the
 *  database of today. A slot that exists already is newer and stays. Returns the builds of the old engines in it. */
async function moveSlots(from: IDBDatabase, to: IDBDatabase) {
    const isOld = ({ value }: { value: any }) => typeof value?.title !== 'undefined';
    const builds = await entries(from, 'buildStore');
    for (const [store, items] of [['cyoaStore', await entries(from, 'cyoaStore')], ['buildStore', builds.filter((item) => !isOld(item))]] as const) {
        const taken = new Set((await entries(to, store)).map(({ key }) => key));
        await write(to, store, (slots) => {
            for (const { key, value } of items) if (!taken.has(key)) slots.put(value, key);
        });
    }
    return builds.filter(isOld);
}

/** Makes `cyoaDB` again for the old engines. Hangs as long as another tab holds it: nothing may wait for this. */
async function remakeOldDB(builds: { value: any }[]) {
    await deleteDB(OLD_DB);
    const old = await openDB(OLD_DB, OLD_STORES);
    await write(old, 'buildStore', (slots) => builds.forEach(({ value }) => slots.put(value)));
    old.close();
}

async function openAll() {
    const db = await openDB('cyoaPlusDB', { cyoaStore: undefined, buildStore: undefined });
    try {
        const old = await openDB(OLD_DB, OLD_STORES);
        const isTaken = old.version > 1;
        const builds = isTaken ? await moveSlots(old, db) : await entries(old, 'buildStore');
        old.close();
        if (isTaken) remakeOldDB(builds).catch(console.error);
        builds.slice(0, SLOTS).forEach(({ value }, i) => {
            Object.assign(oldSaveSlots[i], { stored: true, name: value.title, time: 'Unknown' });
        });
    } catch (error) {
        console.error(error); // The slots of today work without the old ones.
    }
    return db;
}
let opened: Promise<IDBDatabase> | undefined;
const getDB = () => opened ??= openAll().catch((error) => {
    opened = undefined;
    throw error;
});

/** The build an old engine kept under this title: a build code. */
export async function loadOldBuild(title: string): Promise<string> {
    const db = await openDB(OLD_DB, OLD_STORES);
    const { value } = await done(db.transaction('buildStore').objectStore('buildStore').get(title));
    db.close();
    return Array.isArray(value) ? value.join(',') : value;
}

const now = () => new Intl.DateTimeFormat(navigator.language, {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
}).format(new Date());

type Content = Pick<SaveSlot, 'compat'> & { app: unknown };
type AutoSave = { isOn: () => boolean; minutes: () => number };

/** The numbered slots and the auto save of this page in `store`; `content` gives what to save. */
export function createSlots(store: 'buildStore' | 'cyoaStore', content: () => Content | Promise<Content>, autoSave: AutoSave) {
    const slots = $state<SaveSlot[]>(emptySlots());
    const auto = $state<SaveSlot>({ ...emptySlot(0), name: 'Auto Save' });
    const page = () => location.pathname.replace(/\/index\.html$/, '/');
    let waiting: AbortController | undefined;

    async function put(suffix: string, slot: SaveSlot, name: string, given?: Content, time = now()) {
        const saved = { stored: true, name, time, ...given ?? await content() };
        const db = await getDB();
        await write(db, store, (to) => to.put(saved, page() + suffix));
        Object.assign(slot, { stored: true, name, time });
    }

    return {
        slots,
        auto,
        /** Finds out which slots are taken. */
        async init() {
            for (const { key, value } of await entries(await getDB(), store)) {
                if (typeof key !== 'string' || !key.startsWith(page())) continue;
                const suffix = key.slice(page().length);
                // Anything else belongs to a page in a folder below this one.
                const slot = suffix === 'autoSave' ? auto : slots[Number(suffix.match(/^slot-(\d+)$/)?.[1] ?? -1)];
                if (slot) Object.assign(slot, { stored: true, name: value.name ?? slot.name, time: value.time });
            }
        },
        async save(i: number) {
            try {
                await put(`slot-${i}`, slots[i], slots[i].name || emptySlot(i).name);
            } catch (error) {
                say('Failed to save.');
                console.error(error);
            }
        },
        async remove(i: number) {
            const db = await getDB();
            await write(db, store, (from) => from.delete(`${page()}slot-${i}`));
            Object.assign(slots[i], emptySlot(i));
        },
        /** What was saved, or undefined. */
        async load(i: number | 'auto'): Promise<any> {
            const db = await getDB();
            return done(db.transaction(store).objectStore(store).get(page() + (i === 'auto' ? 'autoSave' : `slot-${i}`)));
        },
        /** A record of this page beside the slots (core/player/visit.svelte.ts). */
        async putAs(name: string, value: unknown) {
            await write(await getDB(), store, (to) => to.put(value, page() + name));
        },
        async getAs(name: string): Promise<any> {
            const db = await getDB();
            return done(db.transaction(store).objectStore(store).get(page() + name));
        },
        /** An auto save of an older engine; one made here is newer. */
        async keepOldAutoSave(old: unknown) {
            if (!auto.stored) await put('autoSave', auto, auto.name, { app: old }, 'Unknown');
        },
        /** Starts counting anew; ends by itself when auto save is off. */
        async restartAutoSave() {
            waiting?.abort();
            const { signal } = waiting = new AbortController();
            while (autoSave.isOn()) {
                try {
                    await delay(autoSave.minutes() * 60000, signal);
                } catch {
                    return;
                }
                if (!autoSave.isOn()) return;
                try {
                    await put('autoSave', auto, auto.name);
                    say('Auto-save completed successfully.');
                } catch (error) {
                    console.error(error);
                }
            }
        },
    };
}
export type Slots = ReturnType<typeof createSlots>;

export const buildSlots = createSlots('buildStore', async () => ({ app: await exactCode() }), {
    isOn: () => !!app.buildAutoSaveIsOn, minutes: () => app.buildAutoSaveInterval,
});
