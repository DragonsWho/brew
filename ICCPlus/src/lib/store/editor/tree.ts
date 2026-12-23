// The project as the author has made it, as a tree that never changes: a state of the project is one object, what did not change is
// the same object as in the state before. So a state costs a few KB, two states are compared by looking only at what differs, and
// pictures are never copied (history.svelte.ts keeps the states, docs/history.md).
import { beforePlay } from '$core/store/engine/play-state';
import { PLAY, STYLE } from '$lib/compat/patch';

export type Tree = any;
type Obj = Record<string, any>;

// Play and the editor's own doings on app itself. The same name on a card may be the author's (showAllAddons).
const NOT_THE_GAME = new Set(['tmpRow', 'tmpChoice', 'tmpRequired', 'tmpScore', 'tmpAddon', 'tmpGroup', 'tmpDesignGroup', 'curVolume', 'isMute',
    'showMusicPlayer', 'fadeTransitionColor', 'fadeTransitionTime', 'fadeTransitionIsOn', 'isEditModeOnAll', 'btnBackpackIsOn', 'showAllAddons', 'mdObjects', 'printThis', 'importedChoicesIsOpen', 'editorGameId', 'cafeicc']);
/** More of play than compat needs to know: on a choice, and what discounts leave on a price (the same names on a choice are the author's). */
const OF_CHOICE = new Set(['multiplyPointtypeIsOnCheck', 'dividePointtypeIsOnCheck', 'setPointtypeIsOnCheck', 'startingSumAtMultiply', 'startingSumAtDivide', 'startingSumAtSet', 'selectDelayTimer', 'deselectDelayTimer']);
const OF_SCORE = new Set(['tmpDiscount', 'tmpDisScore', 'dupTextA', 'dupTextB', 'discountedFrom', 'discountScoreCal', 'notStackableDiscount', 'discountBeforeText', 'discountAfterText', 'isChangeDiscount',
    'hideDisValue', 'hideDisIcon', 'discountNum', 'replaceText']);
const isPlayed = (o: Obj, key: string) => 'idx' in o ? PLAY.has(key) || OF_SCORE.has(key) : OF_CHOICE.has(key) || PLAY.has(key) && key !== 'discountShow';
/** What a card or a row that comes back has of play: nothing. Kept in the tree, or it would come back without these fields. */
const AT_REST: Obj = { isActive: false, multipleUseVariable: 0, selectedThisManyTimesProp: 0, currentChoices: 0, isEditModeOn: false, isRequirementOpen: false, index: 0 };

export const isList = Array.isArray;
export const isObj = (value: unknown): value is Obj => !!value && typeof value === 'object' && !isList(value);

const idOf = (x: Tree): string => isObj(x) ? String(x.id || x.idx || '') : '';

/** A field as the author has set it. `was`: the last known value, for the few that play writes over without a trace. */
function valueOf(o: Obj, key: string, was: Obj | undefined) {
    const value = o[key], known = was && key in was;
    switch (key) {
        case 'startingSum': return o.initValue ?? value;
        case 'numMultipleTimesMinus': return was && !known && value === o.initMultipleTimesMinus ? undefined : o.initMultipleTimesMinus ?? value; // "Clear selections" makes it
        case 'numMultipleTimesPluss': return o.forcedActivated && known ? was[key] : value;
        case 'template': return o.defaultTemplate ?? value;
        case 'objectWidth': case 'addonWidth': return o.defaultWidth ?? value;
        case 'image': return o.isImageUpload && o.defaultImage !== undefined ? o.defaultImage : value;
        case 'value': return (o.isRandom || o.useExpression) && known ? was[key] : value; // rolled or counted
        case 'wordChangeSelect': return o.customTextfieldIsOn && known ? was[key] : value; // the player's word
        case 'replaceText': return beforePlay('words', o, key);
        case 'isTrue': return beforePlay('variables', o, key);
        default: return value;
    }
}

/** Any part of the project; `was` itself if nothing differs from it. */
export function read(value: unknown, was: Tree): Tree {
    if (!value || typeof value !== 'object') return value;
    if (isList(value)) {
        const before = isList(was) ? was : undefined, out = new Array(value.length);
        let isSame = before?.length === value.length;
        let ids: Map<string, Tree> | undefined;
        for (let i = 0; i < value.length; i++) {
            let known = before?.[i];
            // Something before it left or came: its own last state is elsewhere.
            if (known !== undefined && idOf(value[i]) !== idOf(known)) known = (ids ??= new Map(before!.map((x) => [idOf(x), x]))).get(idOf(value[i]));
            out[i] = read(value[i], known);
            if (isSame && out[i] !== before![i]) isSame = false;
        }
        return isSame ? before : out;
    }
    return readFields(value as Obj, isObj(was) ? was : undefined, NOTHING);
}
const NOTHING = new Set<string>();

/** The fields of an object but `not`. */
export function readFields(o: Obj, was: Obj | undefined, not: Set<string>, get = valueOf): Obj {
    const out: Obj = {};
    let n = 0, isSame = !!was;
    for (const key of Object.keys(o)) {
        if (not.has(key)) continue;
        let value;
        if (key in AT_REST) {
            if (was ? !(key in was) : 'idx' in o) continue; // came by play
            value = AT_REST[key];
        }
        else if (isPlayed(o, key)) continue;
        else value = read(get(o, key, was), was?.[key]);
        if (value === undefined) continue;
        out[key] = value;
        n++;
        if (isSame && value !== was![key]) isSame = false;
    }
    if (was) for (const key in was) if (key in AT_REST && !(key in out) && !not.has(key)) { out[key] = was[key]; n++; }
    return isSame && n === Object.keys(was!).length ? was! : out;
}
export const ROW_LISTS = new Set(['objects']);
export const readRow = (row: Obj, was?: Obj) => readFields(row, was, ROW_LISTS, (o, key, was) => o[key] === undefined ? undefined : key === 'template' || key === 'objectWidth' || key === 'image' ? valueOf(o, key, was) : beforePlay('rows', o, key));
/** One field of app; undefined for those that are not the game's. */
export function readTop(app: Obj, key: string, was: Tree): Tree {
    if (NOT_THE_GAME.has(key) || PLAY.has(key)) return undefined;
    if (key !== 'styling' || !app.styling) return read(app[key], was);
    return readFields(app.styling, was, NOTHING, (o, field) => {
        const start = STYLE.find((x) => x[2] === field)?.[1];
        return start && app[start] !== undefined ? app[start] : o[field];
    });
}
export const isOfGame = (key: string) => !NOT_THE_GAME.has(key) && !PLAY.has(key);

/** Equal in content, not only the same object. */
export function equal(a: Tree, b: Tree): boolean {
    if (a === b || a !== a && b !== b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || isList(a) !== isList(b)) return false;
    if (isList(a)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && equal(a[key], b[key]));
}

/** For the project: it must not get a part of the tree itself. Texts are shared, not copied. */
export const copyTree = (tree: Tree): Tree => isList(tree) ? tree.map(copyTree) : isObj(tree) ? Object.fromEntries(Object.entries(tree).map(([key, value]) => [key, copyTree(value)])) : tree;

/** How much text came that was not there before: pictures above all. */
export function weight(next: Tree, was: Tree): number {
    if (next === was) return 0;
    if (typeof next === 'string') return next.length;
    if (!next || typeof next !== 'object') return 8;
    let sum = 50;
    if (isList(next)) for (let i = 0; i < next.length; i++) sum += 8 + (next[i] === was?.[i] ? 0 : weight(next[i], was?.[i]));
    else for (const key in next) sum += 8 + (next[key] === was?.[key] ? 0 : weight(next[key], was?.[key]));
    return sum;
}

/** Writes into the live project what turns the state `cur` into `next`. `live` must be in the state `cur`. Things that stay keep their
 *  objects, so the page and the lookup maps go on with them. True: something came, left, moved or got another id. */
export function change(live: Obj, cur: Obj, next: Obj): boolean {
    let isMoved = false;
    for (const key of new Set([...Object.keys(cur), ...Object.keys(next)])) {
        const from = cur[key], to = next[key];
        if (from === to || key in AT_REST) continue;
        if (to === undefined) delete live[key];
        else if (isObj(from) && isObj(to) && live[key]) isMoved = change(live[key], from, to) || isMoved;
        else if (isList(from) && isList(to) && live[key]) isMoved = changeList(live[key], from, to) || isMoved;
        else {
            live[key] = copyTree(to);
            isMoved ||= key === 'id' || key === 'idx' || typeof to === 'object';
        }
    }
    return isMoved;
}
function changeList(live: any[], cur: Tree[], next: Tree[]): boolean {
    const had = Array.from(live), left = new Map<Tree, number>(), ids = new Map<string, number>();
    cur.forEach((node, i) => { if (isObj(node)) { left.set(node, i); if (idOf(node)) ids.set(idOf(node), i); } });
    const used = new Set<number>();
    const take = (i: number | undefined) => { if (i === undefined || used.has(i)) return -1; used.add(i); return i; };
    const from = next.map((node) => take(left.get(node)));
    next.forEach((node, i) => { if (from[i] < 0 && isObj(node)) from[i] = take(ids.get(idOf(node))); });
    // Without ids, or with another one, the one in the same place.
    if (cur.length === next.length) next.forEach((node, i) => { if (from[i] < 0 && isObj(node) && isObj(cur[i])) from[i] = take(i); });
    let isMoved = cur.length !== next.length;
    next.forEach((node, i) => {
        const at = from[i];
        const item = at < 0 ? copyTree(node) : had[at];
        if (at >= 0) isMoved = change(item, cur[at], node) || isMoved;
        if (at === i || at < 0 && i < cur.length && !isObj(node) && !isList(node) && cur[i] === node) return;
        live[i] = item;
        if (at >= 0 || typeof node === 'object') isMoved = true;
    });
    if (live.length > next.length) live.length = next.length;
    return isMoved;
}
