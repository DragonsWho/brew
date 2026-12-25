// The state of a game that is being played, exactly: everything play has written into the project, found by comparing it with the
// project as nobody has played it (`tree`). Put back as it was: a build code says only what is taken, not in which order.
// The editor keeps it with each step of its history, a build carries it along (exact-build.ts).
import { activatedMap, app, choiceMap, mdObjects, rowMap, tmpActivatedMap } from '../state/app.svelte';
import type { Row } from '../types';
import { copyTree, equal, type Tree } from '../util/tree';
import { playRecords, putPlayRecords } from './play-state';
import { PLAYED, STYLE } from './played-fields';
import { talks } from './talk';

type Obj = Record<string, any>;
type Copy = { list: (typeof LISTS)[number]; after?: string; /** The how manieth of all rows it came. */ at?: number; row: Tree };
export type Play = { of: Record<string, Obj>; copies: Copy[]; taken: Tree[]; waiting: Tree[]; talks: Tree[]; /** Cards that multiply, divide or set points, in the order they were taken. */ order: string[]; records: ReturnType<typeof playRecords> };

export const LISTS = ['rows', 'backpack'] as const;
/** Rows that play has copied from others (editing/rows.ts) come again with the choice that makes them. */
export const isCopy = (row: Row) => isCopyId(row.id);
export const isCopyId = (id: string) => /\/D#\d+$/.test(id);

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
export function each(tree: Tree, see: (name: string, fields: string[], live: Obj, node: Obj) => void) {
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

export const isSame = (a: any, b: any) => a === b || (a === false || a === undefined) && (b === false || b === undefined) || !!a && typeof a === 'object' && equal(a, b);

/** What play has made of the project; `tree` is what the author has made of it, now. */
export function playNow(tree: Tree): Play {
    const of: Record<string, Obj> = {}, order = [...rowMap.keys()];
    each(tree, (name, fields, live, node) => {
        for (const key of fields) if (!isSame(live[key], node[key])) (of[name] ??= {})[key] = copyTree(live[key]);
    });
    return {
        of,
        copies: LISTS.flatMap((list) => app[list].flatMap((row, i) => isCopy(row) ? [{ list, after: app[list][i - 1]?.id, at: order.indexOf(row.id), row: copyTree(row) }] : [])),
        taken: [...activatedMap].map(([id, how]) => [id, { ...how }]),
        waiting: [...tmpActivatedMap].map(([id, how]) => [id, { ...how }]),
        talks: [...talks].map(([id, said]) => [id, [...said]]),
        order: mdObjects.map(({ id }) => id),
        records: playRecords(),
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
        // A row has as many flags as play has set: not all of them are on the live one.
        for (const key of new Set([...fields, ...Object.keys(own ?? {})])) {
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
    if (!equal(mdObjects.map(({ id }) => id), play.order)) mdObjects.splice(0, mdObjects.length, ...play.order.flatMap((id) => choiceMap.get(id)?.choice as never ?? []));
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

/** The fields play can write, as they are before anybody plays: all that is needed of a `tree` where nobody edits (the viewer). */
export function restTree(): Tree {
    const pick = (from: Obj, fields: string[]) => Object.fromEntries(fields.filter((key) => from[key] !== undefined).map((key) => [key, copyTree(from[key])]));
    const card = (choice: Obj): Obj => ({ ...pick(choice, FIELDS.card), scores: listed(choice.scores).map((score) => pick(score, FIELDS.score)), addons: listed(choice.addons).map((addon) => addon.isSelectable ? card(addon) : {}) });
    const rows = (list: Row[]) => list.map((row) => ({ ...pick(row, rowFields(row, row)), objects: row.objects.map(card) }));
    return {
        ...pick(app, FIELDS.page), rows: rows(app.rows), backpack: rows(app.backpack), styling: pick(app.styling as Obj, FIELDS.look),
        pointTypes: app.pointTypes.map((x) => pick(x, FIELDS.point)), words: app.words.map((x) => pick(x, FIELDS.word)), variables: app.variables.map((x) => pick(x, FIELDS.variable)),
    };
}
