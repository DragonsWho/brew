// The game being played while the author edits it, as history.svelte.ts keeps it with a step: what play has written into the project,
// found by comparing it with the author's tree. Put back as it was: a build code says only what is taken, not in which order.
import { activatedMap, app, choiceMap, pointTypeMap, tmpActivatedMap } from '$core/store/state/app.svelte';
import { playRecords, putPlayRecords } from '$core/store/engine/play-state';
import { expDiscount } from '$core/store/engine/discount';
import { rounded } from '$core/store/engine/recalculate';
import { isCounted } from '$core/store/engine/targets';
import { talks } from '$core/store/engine/talk';
import type { Row } from '$core/store/types';
import { PLAYED, STYLE } from '$lib/compat/patch';
import { timesPaid } from './objects';
import { copyTree, equal, isObj, type Tree } from './tree';

type Obj = Record<string, any>;
type Copy = { list: (typeof LISTS)[number]; after?: string; row: Tree };
export type Play = { of: Record<string, Obj>; copies: Copy[]; taken: Tree[]; waiting: Tree[]; talks: Tree[]; records: ReturnType<typeof playRecords> };

export const LISTS = ['rows', 'backpack'] as const;
/** Rows that play has copied from others (editing/rows.ts) come again with the choice that makes them. */
export const isCopy = (row: Row) => /\/D#\d+$/.test(row.id);

// The fields play writes. Those of the editor and those that are only an order of things are not among them.
const NOT_PLAY = ['isEditModeOn', 'isSimpleEditMode', 'version', 'index'];
const less = (keys: Iterable<string>) => [...keys].filter((key) => !NOT_PLAY.includes(key));
const FIELDS = {
    row: ['currentChoices', 'allowedChoices', 'template', 'defaultTemplate', 'templateStack', 'objectWidth', 'defaultWidth', 'widthStack', 'image', 'defaultImage', 'textIsRemoved'],
    card: less([...PLAYED.choice, 'numMultipleTimesMinus', 'numMultipleTimesPluss', 'template', 'objectWidth', 'addonWidth', 'image', 'wordChangeSelect']),
    score: less([...PLAYED.score, 'value']),
    point: ['startingSum'],
    word: ['replaceText'],
    variable: ['isTrue'],
    page: ['btnBackpackIsOn', 'showAllAddons', ...STYLE.flatMap(([stack, start]) => [stack, start])],
    look: STYLE.map((x) => x[2]),
};
const listed = (list: Tree[] | undefined): Tree[] => list ?? [];

/** Everything play can have written into: its name, the fields, the live object and the author's node of it. */
function each(tree: Tree, see: (name: string, fields: string[], live: Obj, node: Obj) => void) {
    const card = (live: Obj, node: Obj) => {
        see(`c ${live.id}`, FIELDS.card, live, node);
        listed(live.scores).forEach((score, i) => see(`s ${score.idx}`, FIELDS.score, score, node.scores[i]));
    };
    for (const name of LISTS) app[name].filter((row) => !isCopy(row)).forEach((row, i) => {
        const node = tree[name][i];
        see(`r ${row.id}`, rowFields(row, node), row as Obj, node);
        row.objects.forEach((choice, j) => {
            card(choice, node.objects[j]);
            listed(choice.addons).forEach((addon, k) => { if (addon.isSelectable) card(addon, node.objects[j].addons[k]); });
        });
    });
    app.pointTypes.forEach((x, i) => see(`p ${x.id}`, FIELDS.point, x as Obj, tree.pointTypes[i]));
    app.words.forEach((x, i) => see(`w ${x.id}`, FIELDS.word, x as Obj, tree.words[i]));
    app.variables.forEach((x, i) => see(`v ${x.id}`, FIELDS.variable, x as Obj, tree.variables[i]));
    see('page', FIELDS.page, app as Obj, tree);
    see('look', FIELDS.look, app.styling as Obj, tree.styling);
}
/** Hidden parts of a row are flags with many names. */
const rowFields = (row: Row, node: Obj) => [...FIELDS.row, ...Object.keys({ ...row, ...node }).filter((key) => key.endsWith('Removed') && !FIELDS.row.includes(key))];

const isSame = (a: any, b: any) => a === b || (a === false || a === undefined) && (b === false || b === undefined) || !!a && typeof a === 'object' && equal(a, b);

/** What play has made of the project; `tree` is what the author has made of it, now. */
export function playNow(tree: Tree): Play {
    const of: Record<string, Obj> = {};
    each(tree, (name, fields, live, node) => {
        for (const key of fields) if (!isSame(live[key], node[key])) (of[name] ??= {})[key] = copyTree(live[key]);
    });
    return {
        of,
        copies: LISTS.flatMap((list) => app[list].flatMap((row, i) => isCopy(row) ? [{ list, after: app[list][i - 1]?.id, row: copyTree(row) }] : [])),
        taken: [...activatedMap].map(([id, how]) => [id, { ...how }]),
        waiting: [...tmpActivatedMap].map(([id, how]) => [id, { ...how }]),
        talks: [...talks].map(([id, said]) => [id, [...said]]),
        records: playRecords(),
    };
}

/** The game `now`, played on after the edit that is undone or done again: what is taken was taken anew before the edit went (`from`) and
 *  after (`to`). Only what differs between these two is the edit's doing; the rest stays as the player's clicks have left it. */
export function onlyEdit(now: Play, from: Play, to: Play): Play {
    const SUMS = ['startingSum', 'currentChoices', 'allowedChoices'], of: Record<string, Obj> = {};
    for (const name of new Set([...Object.keys(now.of), ...Object.keys(from.of), ...Object.keys(to.of)])) {
        const [n, a, b] = [now, from, to].map((play) => play.of[name] ?? {});
        for (const key of new Set([...Object.keys(n), ...Object.keys(a), ...Object.keys(b)])) {
            const value = isSame(a[key], b[key]) ? n[key] : SUMS.includes(key) && [n, a, b].every((x) => typeof x[key] === 'number') ? n[key] + b[key] - a[key] : b[key];
            if (value !== undefined) (of[name] ??= {})[key] = value;
        }
    }
    const merge = (now: Tree[], from: Tree[], to: Tree[]) => {
        const [a, b] = [from, to].map((list) => new Map<string, Tree>(list as [string, Tree][])), isSame = (id: string) => equal(a.get(id), b.get(id)), known = new Set(now.map(([id]) => id));
        return [...now.flatMap(([id, how]) => isSame(id) ? [[id, how]] : b.has(id) ? [[id, b.get(id)]] : []), ...to.filter(([id]) => !known.has(id) && !isSame(id))];
    };
    const ids = (play: Play) => play.copies.map(({ row }) => row.id);
    return {
        of, taken: merge(now.taken, from.taken, to.taken), waiting: merge(now.waiting, from.waiting, to.waiting), talks: now.talks, records: merge(now.records as never, from.records as never, to.records as never) as never,
        copies: equal(ids(from), ids(to)) ? now.copies : to.copies,
    };
}

const refill = (map: Map<string, any>, items: Tree[]) => {
    if (equal([...map].map(([id, x]) => [id, x]), items)) return;
    map.clear();
    for (const [id, x] of items) map.set(id, copyTree(x));
};
/** The other way round. The live project must be what `tree` says, without its copied rows. */
export function putPlay(play: Play, tree: Tree) {
    each(tree, (name, fields, live, node) => {
        const own = play.of[name];
        for (const key of fields) {
            const value = own && key in own ? own[key] : node[key];
            if (isSame(live[key], value)) continue;
            if (value === undefined) delete live[key];
            else live[key] = copyTree(value);
        }
    });
    putCopies(play.copies.map((x) => ({ ...x, row: copyTree(x.row) })));
    putPlayRecords(play.records);
    refill(talks, play.talks);
    refill(tmpActivatedMap, play.waiting);
    refill(activatedMap, play.taken);
}
/** Takes the copied rows out: the author's tree does not know them. */
export function takeCopies(): Copy[] {
    const out: Copy[] = [];
    for (const list of LISTS) {
        if (!app[list].some(isCopy)) continue;
        app[list].forEach((row, i) => { if (isCopy(row)) out.push({ list, after: app[list][i - 1]?.id, row }); });
        app[list] = app[list].filter((row) => !isCopy(row));
    }
    return out;
}
export function putCopies(copies: Copy[]) {
    for (const { list, after, row } of copies) {
        const at = after === undefined ? 0 : app[list].findIndex((x) => x.id === after) + 1 || app[list].length;
        app[list].splice(at, 0, row);
    }
}

// Which edits can matter to what is taken. Everything else leaves the game being played alone.
/** These change what the player sees, never how a card behaves. */
const PLAIN = /^(title|text|titleText|debugTitle|image|imageLink|textRules|isPrivateStyling|private\w+|editor\w*|customCSS|custom\w*Fonts|googleFonts|styling|textStyles|beforeText|afterText|name)$/;
const differ = (cur: Obj, next: Obj) => [...new Set([...Object.keys(cur), ...Object.keys(next)])].filter((key) => cur[key] !== next[key] && !equal(cur[key], next[key]));
const isPlain = (cur: Obj, next: Obj, but: string[] = []) => differ(cur, next).every((key) => but.includes(key) || PLAIN.test(key));

/** When amounts of prices are all that differs: what is to be done once they are written, each card that has paid pays the other amount.
 *  Nothing is taken anew, so the order of the clicks does not matter. undefined: there is more to the edit. */
export function onlyPrices(cur: Tree, next: Tree): (() => void) | undefined {
    const pairs: [Obj, Obj][] = [], INSIDE: Record<string, string[]> = { rows: ['objects'], backpack: ['objects'], objects: ['scores', 'addons'], addons: ['scores'] };
    /** The two hold the same things in the same order, and nothing else than amounts differs in them. */
    const isAlike = (a: Obj, b: Obj, lists: string[]): boolean => isPlain(a, b, lists) && lists.every((key) => {
        const x = a[key], y = b[key];
        if (x === y) return true;
        if (!Array.isArray(x) || !Array.isArray(y) || x.length !== y.length) return false;
        return x.every((one: Obj, i: number) => {
            if (one === y[i]) return true;
            if (key === 'scores') return one.idx === y[i].idx && isPlain(one, y[i], ['value']);
            if (one.id !== y[i].id) return false;
            pairs.push([one, y[i]]);
            return isAlike(one, y[i], INSIDE[key]);
        });
    });
    if (!isAlike(cur, next, [...LISTS]) || LISTS.some((name) => app[name].some(isCopy))) return undefined;
    const paid: (() => void)[] = [];
    for (const [a, b] of pairs) for (const [i, was] of listed(a.scores).entries()) {
        const card = choiceMap.get(a.id)?.choice, score = card?.scores[i];
        if (was.value === b.scores[i].value || !card?.isActive) continue;
        const point = score && pointTypeMap.get(score.id), isLess = !!score?.appliedDiscount && !!score.discounts;
        if (!point || score.isRandom || score.useExpression || Number(score.value) !== Number(was.value) || isCounted(card) && (isLess || card.multipleUseVariable < 0)) return undefined;
        const amount = () => rounded(point, isLess ? score.discountScore! : score.value), before = amount(), times = timesPaid(card, score);
        paid.push(() => {
            if (isLess) expDiscount(point, score);
            point.startingSum += times * (before - amount());
        });
    }
    return () => paid.forEach((pay) => pay());
}

type Place = { card: Obj; row: Obj };
export function matters(cur: Tree, next: Tree): boolean {
    if (!activatedMap.size && !tmpActivatedMap.size) return false;
    const changed = differ(cur, next);
    if (changed.includes('styling') && STYLE.some(([stack, , field]) => app[stack as never] && cur.styling[field] !== next.styling[field])) return true;
    const isStructure = (key: string) => (LISTS as readonly string[]).includes(key);
    if (changed.every((key) => !isStructure(key) && PLAIN.test(key))) return false;

    // Every name that something taken has in its fields: ids of cards, rows, groups, points, words…
    const names = new Set<string>(), base = (id: string) => id.replace(/\/D#\d+/, '');
    const taken = new Set([...activatedMap.keys(), ...tmpActivatedMap.keys()].map(base));
    const mention = (node: Tree, key = '') => {
        if (typeof node === 'string') {
            if (node.startsWith('data:')) return;
            names.add(node);
            if (/[,{/ ]/.test(node)) for (const part of node.split(/\/ON#[-\d]+|\/D#\d+|[,\s{}()+*=<>&|!]+/)) names.add(part);
        }
        else if (Array.isArray(node)) for (const x of node) mention(x, key);
        else if (isObj(node)) for (const x in node) if (!PLAIN.test(x) || x === 'textRules') mention(node[x], x);
    };
    const isTaken = (card: Obj) => taken.has(card.id) || listed(card.addons).some((x) => x.isSelectable && taken.has(x.id));
    const places = (tree: Tree) => {
        const all = new Map<string, Place>();
        for (const name of LISTS) for (const row of tree[name]) for (const card of row.objects) {
            all.set(card.id, { card, row });
            if (isTaken(card)) mention(card);
        }
        return all;
    };
    const was = places(cur), is = places(next);
    const named = (x: Obj) => names.has(x.id) || listed(x.groups).some((id) => names.has(id)) || taken.has(x.id);
    const isOfPlay = (card: Obj, row: Obj) => [card, ...listed(card.addons).filter((x) => x.isSelectable)].some((x) => named(x) || x.isAutoActive) || names.has(row.id) || listed(row.groups).some((id) => names.has(id));

    for (const key of changed) {
        if (isStructure(key)) {
            const [from, to] = [cur, next].map((tree) => new Map<string, Obj>(tree[key].map((row: Obj) => [row.id, row])));
            for (const id of new Set([...from.keys(), ...to.keys()])) {
                const a = from.get(id), b = to.get(id);
                if (a === b) continue;
                if (a && b ? !isPlain(a, b, ['objects']) : true) for (const row of [a, b]) if (row && (named(row) || row.objects.some(isTaken))) return true;
            }
        }
        else if (Array.isArray(cur[key]) && Array.isArray(next[key]) && cur[key].concat(next[key]).every((x: Tree) => isObj(x) && x.id)) {
            const [from, to] = [cur, next].map((tree) => new Map<string, Obj>(tree[key].map((x: Obj) => [x.id, x])));
            for (const id of new Set([...from.keys(), ...to.keys()])) {
                const a = from.get(id), b = to.get(id);
                if (a !== b && !(a && b && isPlain(a, b)) && (names.has(id) || taken.has(id))) return true;
            }
        }
    }
    if (changed.some(isStructure)) for (const id of new Set([...was.keys(), ...is.keys()])) {
        const a = was.get(id), b = is.get(id);
        if (a?.card === b?.card && a?.row.id === b?.row.id) continue;
        if (a && b && a.row.id === b.row.id && isPlain(a.card, b.card)) continue;
        for (const x of [a, b]) if (x && isOfPlay(x.card, x.row)) return true;
    }
    return false;
}
