// The game being played while the author edits it, as history.svelte.ts keeps it with a step.
import { activatedMap, app, choiceMap, pointTypeMap, tmpActivatedMap } from '$core/store/state/app.svelte';
import { expDiscount } from '$core/store/engine/discount';
import { isSame, LISTS, isCopy, playNow, putCopies, putPlay, takeCopies, type Play } from '$core/store/engine/kept-play';
import { rounded } from '$core/store/engine/recalculate';
import { isCounted } from '$core/store/engine/targets';
import { PLAIN, STYLE } from '$core/store/engine/played-fields';
import { timesPaid } from './objects';
import { equal, isObj, type Tree } from './tree';

export { isCopy, LISTS, playNow, putCopies, putPlay, takeCopies, type Play };
type Obj = Record<string, any>;
const listed = (list: Tree[] | undefined): Tree[] => list ?? [];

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
        of, taken: merge(now.taken, from.taken, to.taken), waiting: merge(now.waiting, from.waiting, to.waiting), talks: now.talks, order: now.order, records: merge(now.records as never, from.records as never, to.records as never) as never,
        copies: equal(ids(from), ids(to)) ? now.copies : to.copies,
    };
}

// Which edits can matter to what is taken. Everything else leaves the game being played alone.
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
            delete score.paid; // it is the new price now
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
