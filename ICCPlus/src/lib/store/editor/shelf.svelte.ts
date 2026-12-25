// The shelf: cards, rows, sets of requirements and prices the author keeps at hand. Two of them: one lies in the project (never in the
// game of the players), one in this browser for all games, and in the author's account if there is one (account.svelte.ts).
import { t } from './words.svelte';
import { done, openDB, write } from '$core/store/persist/idb';
import { deleteDiscount } from '$core/store/engine/discount';
import { app, pointTypeMap } from '$core/store/state/app.svelte';
import type { Choice, Requireds, Row, Score } from '$core/store/types';
import { leftOut } from './clipboard';
import { DEMO, gameId } from './drafts.svelte';
import { choiceName, rowName } from './labels';
import { renamed } from './readable-ids';
import { renameRefs } from './refs';
import { addCopiedPrice, copyOf, insertChoice, insertRow } from './objects';
import { companionsOf, keepIds, settle, type Companions } from './shared-clip';

export type ThingKind = 'card' | 'row' | 'rules' | 'price';
export type Thing = {
    id: string; kind: ThingKind; time: number; /** Of requirements their name, of others a note of the author. */ name?: string;
    /** A card, a row, or a list of requirements or prices. */ data: any;
    /** The card or row of the game it was copied from. */ of?: string;
    /** On its way out of the game: which one, and the points, words and pictures it uses. */ home?: string; with?: Companions;
    /** Taken off the common shelf: the other devices have to hear of it. */ gone?: boolean;
};

/** Not crypto.randomUUID: a page without https does not have it. Nor Math.random: the tests seed it. */
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
const tab = newId();
/** Two tabs with the demo are two games. */
const home = () => (gameId() && gameId() !== DEMO ? gameId() : tab);
export const isForeign = (thing: Thing) => !!thing.home && thing.home !== home();

export const shelf = $state<{ /** What is shown; at first that of the game, of the demo that for all games. */ isCommon?: boolean; error: string; /** Being dragged, from here. */ held?: Thing; /** Something of it is on its way to the page. */ isOut?: boolean }>({ error: '' });
export const isCommon = () => shelf.isCommon ?? gameId() === DEMO;
let common = $state.raw<Thing[]>([]);
export const thingsOn = (all: boolean) => (all ? common.filter(({ gone }) => !gone) : app.editorShelf ?? []);

// ---- what goes there ----
const thing = (kind: ThingKind, data: unknown, of?: string): Thing => ({ id: newId(), kind, time: Date.now(), data, ...(of ? { of } : {}) });
const atRest = (card: Choice) => {
    card.isActive = false;
    for (const key of ['forcedActivated', 'appliedDisChoices']) delete card[key];
    card.scores?.forEach(still);
    return card;
};
const still = (score: Score) => {
    for (const key of ['isActive', 'isActiveMul', 'isActiveMulMinus', 'setValue', 'paid'] as const) delete score[key];
    deleteDiscount(score);
    return score;
};
export const cardThing = (choice: Choice) => thing('card', atRest(copyOf(choice)), choice.id);
export function rowThing(row: Row) {
    const data = copyOf(row);
    data.isEditModeOn = false;
    data.objects.forEach(atRest);
    return thing('row', data, row.id);
}
/** Those that write themselves for a group stay with it. */
export const rulesThing = (list: Requireds[]) => thing('rules', copyOf(list.filter((req) => !req.editorGroup)));
export const priceThing = (scores: Score[]) => thing('price', copyOf(scores).map(still));

const isSame = (a: Thing, b: Thing) => a.kind === b.kind && JSON.stringify(a.data) === JSON.stringify(b.data);
/** With all it needs in another game. */
export const packed = (it: Thing): Thing => (it.home ? it : { ...copyOf(it), home: home(), with: companionsOf(JSON.stringify(it.data)) });
export function shelve(it: Thing, all = isCommon()) {
    if (all) return void keep({ ...(common.find((one) => !one.gone && isSame(one, it)) ?? packed({ ...it, id: newId() })), time: Date.now() });
    app.editorShelf ??= [];
    const old = app.editorShelf.findIndex((one) => isSame(one, it));
    const [one] = old < 0 ? [{ ...it, id: newId() }] : app.editorShelf.splice(old, 1);
    app.editorShelf.unshift(one);
}
export function takeOff(it: Thing) {
    if (common.some(({ id }) => id === it.id)) return void keep({ id: it.id, kind: it.kind, time: Date.now(), data: null, gone: true });
    app.editorShelf = app.editorShelf?.filter(({ id }) => id !== it.id);
}
export function changeThing({ id }: Thing, data: unknown, name = '') {
    const old = common.find((one) => one.id === id), mine = app.editorShelf?.find((one) => one.id === id), next = name.trim();
    if (old) return void keep({ ...old, data, name: next || undefined, time: Date.now() });
    if (!mine) return;
    mine.data = data;
    if (next) mine.name = next;
    else delete mine.name;
}

// ---- what comes from there ----
/** Points and words of another game come along, what it cannot have here goes; says so. */
function here<T extends Row | Choice>(it: Thing): T {
    const data = copyOf(it.data) as T;
    leftOut(settle([data], it.with ?? { points: [], words: [] }));
    return data;
}
/** The ids it had, where they are free: cut out and put back, it is still the one others ask for. */
export const putCard = (it: Thing, row: Row, at?: number) => insertChoice(row, here<Choice>(it), at, keepIds);
export const putRow = (it: Thing, at?: number) => insertRow(app.rows, here<Row>(it), at, keepIds);
/** Added to those that are there; the same one is not there twice. Returns how many are new. */
export function giveRules(it: Thing, to: { requireds: Requireds[] }): number {
    const { requireds } = here<Choice>({ ...it, data: { requireds: it.data } }), has = new Set((to.requireds ??= []).map((req) => JSON.stringify(req)));
    // No card can need itself.
    const fresh = requireds.filter((req) => !has.has(JSON.stringify(req)) && !(req.type === 'id' && 'id' in to && req.reqId.split('/ON#')[0] === to.id));
    to.requireds.push(...fresh);
    return fresh.length;
}
/** A card has one price in each kind of points: returns those that were there already and stay as they are. */
export function givePrices(it: Thing, to: Choice): Score[] {
    const { scores } = here<Choice>({ ...it, data: { scores: it.data } }), old: Score[] = [], before = [...to.scores ?? []];
    for (const score of scores) {
        const there = before.find(({ id }) => id === score.id);
        if (there) old.push(there);
        else if (pointTypeMap.has(score.id)) addCopiedPrice(to, score);
    }
    return old;
}
export function nameOfThing(it: Thing, say: (rule: Requireds) => string): string {
    if (it.kind === 'rules' && it.name) return it.name; // of the others it is a note
    if (it.kind === 'card') return choiceName(it.data);
    if (it.kind === 'row') return rowName(it.data);
    if (it.kind === 'price') return (it.data as Score[]).map((score) => [score.beforeText, score.isRandom || score.useExpression ? '…' : Math.abs(score.value), score.afterText].filter((part) => part !== '').join(' ')).join(', ');
    return (it.data as Requireds[]).map(say).join(', ') || t('Requirements');
}

// Saving gives cards readable ids: what names them here follows.
renamed.on = (ids) => {
    const point = (one: Thing) => { if (one.of) one.of = ids.choice.get(one.of) ?? ids.row.get(one.of) ?? one.of; };
    const follow = (one: Thing) => { renameRefs(one.data, ids); point(one); return one; };
    app.editorShelf?.forEach(point); // its requirements have followed with the game
    const mine = common.filter((one) => one.home === home() && !one.gone);
    const next = mine.map((one) => follow(copyOf(one))).filter((one, i) => JSON.stringify(one) !== JSON.stringify(mine[i]));
    if (next.length) void store(next.map((one) => ({ ...one, time: Date.now() })));
};

// ---- from tab to tab: dragged, or copied ----
export const MIME = 'application/x-brew';
const KINDS: ThingKind[] = ['card', 'row', 'rules', 'price'];
/** While it is dragged only the names of the types can be read. */
export const typeOf = (kind: ThingKind) => `${MIME}-${kind}`;
export const kindIn = (data: DataTransfer | null) => KINDS.find((kind) => data?.types.includes(typeOf(kind)));
export function readThing(text: string): Thing | undefined {
    try {
        const it = JSON.parse(text) as Thing;
        if (!KINDS.includes(it.kind) || !it.data || Array.isArray(it.data) !== (it.kind === 'rules' || it.kind === 'price')) return;
        if (it.kind === 'row' && !Array.isArray(it.data.objects)) return;
        return it;
    } catch { return undefined; }
}

// ---- the shelf for all games ----
const DB = 'brewShelf';
let opened: Promise<IDBDatabase> | undefined;
const db = () => (opened ??= openDB(DB, { things: undefined }));
const wire = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('brew-shelf');
export const shelfHooks: { /** The author has changed it. */ onChanged?: () => void } = {};
const MONTHS = 90 * 24 * 3600_000;

export async function readCommon() {
    try {
        const all = await done((await db()).transaction('things').objectStore('things').getAll()) as Thing[];
        common = all.sort((a, b) => b.time - a.time);
    } catch (error) { console.error(error); }
}
async function store(list: Thing[]) {
    const ids = new Set(list.map(({ id }) => id)), old = common.filter((one) => one.gone && Date.now() - one.time > MONTHS && !ids.has(one.id));
    common = [...list, ...common.filter((one) => !ids.has(one.id) && !old.includes(one))].sort((a, b) => b.time - a.time);
    try {
        await write(await db(), 'things', (to) => { for (const one of list) to.put($state.snapshot(one), one.id); for (const one of old) to.delete(one.id); });
        shelf.error = '';
        wire?.postMessage('changed');
    } catch (error) {
        console.error(error);
        shelf.error = t('There is no room in this browser: it is gone when the page is closed.');
    }
}
async function keep(it: Thing) {
    await store([it]);
    shelfHooks.onChanged?.();
}
/** All of it, with what is gone: for the account. */
export const allCommon = () => common;
/** What another device has; the later change of each counts. */
export async function mergeCommon(list: Thing[]) {
    const mine = new Map(common.map((one) => [one.id, one.time]));
    const news = list.filter((one) => typeof one?.id === 'string' && (one.gone || readThing(JSON.stringify(one))) && one.time > (mine.get(one.id) ?? 0));
    if (news.length) await store(news);
}
/** Returns how to stop. */
export function watchShelf() {
    void readCommon();
    const heard = () => void readCommon();
    wire?.addEventListener('message', heard);
    return () => wire?.removeEventListener('message', heard);
}
