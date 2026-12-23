// Ctrl+Z for everything (docs/history.md). Nobody has to tell of an edit: each card, each row and each field of app is watched by an
// effect of its own that only notes "changed". When the author's gesture is over, what was noted is read again and the project as it is
// now becomes a step, a tree (tree.ts) that shares everything unchanged with the one before.
import { flushSync, untrack } from 'svelte';
import { app, activatedMap, choiceMap, globalReqMap, groupMap, objectDesignMap, pointTypeMap, rowDesignMap, rowMap, scoreSet, sfxMap, tmpActivatedMap, variableMap, wordMap } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { loadActivated } from '$core/store/engine/load-build';
import { loadSfx } from '$core/store/media/sfx';
import { applyCustomCSS } from '$core/store/styling/styling';
import { getSelectedObjectId } from '$core/store/text/labels';
import type { Choice, Row, SelectableAddon } from '$core/store/types';
import { listFonts } from './fonts';
import { renumber } from './objects';
import { categoryMap } from './state.svelte';
import { change, equal, isOfGame, read, readRow, readTop, weight, type Tree } from './tree';
import { showSnack } from './ui-misc';
import { tell, whereIs } from './what-changed';

type Step = { tree: Tree; at: number; weight: number; /** The slider or color field that made it. */ by?: Element };
const MOST = 200, HEAVIEST = 250e6; // steps; letters kept only for steps, pictures above all
const LISTS = ['rows', 'backpack'] as const;

let steps: Step[] = [], now = 0, start: Tree, ahead: Tree;
/** For the buttons. `turn` is another number after every step, undo and redo. */
export const history = $state({ canUndo: false, canRedo: false, turn: 0 });
let turns = 0;
const show = () => { history.turn = ++turns; history.canUndo = now > 0; history.canRedo = now < steps.length - 1; };

// What is watched. `node`: the last reading.
type Watch = { node: any; look: () => void; stop: () => void };
const dirty = new Set<Watch>();
let isRestoring = false;
function watch(readIt: (was: any) => any): Watch {
    const it: Watch = {
        node: undefined, stop: () => {},
        look() {
            it.stop();
            let isFirst = true;
            // The second run reads nothing: from then on a change costs nothing until somebody looks again.
            it.stop = $effect.root(() => { $effect.pre(() => {
                if (!isFirst) return noted(it);
                isFirst = false;
                it.node = readIt(it.node);
            }); });
        },
    };
    it.look();
    return it;
}
function noted(it: Watch) {
    dirty.add(it);
    if (!isRestoring) wait();
}

type Rows = { list: Watch; rows: Map<Row, { own: Watch; cards: Watch; tree: Tree }>; tree: Tree[] };
let keys: Watch | undefined;
const fields = new Map<string, Watch>();
const cards = new Map<Choice, Watch>();
const lists: Partial<Record<(typeof LISTS)[number], Rows>> = {};
const same = (a: unknown[] | undefined, b: unknown[]) => a?.length === b.length && b.every((x, i) => x === a[i]);
/** Rows that play has copied from others (editing/rows.ts) come again with the choice that makes them. */
const isCopy = (row: Row) => /\/D#\d+$/.test(row.id);

/** The tree of the project as it is now. */
const look = () => untrack(readAll);
function readAll(): Tree {
    for (const it of dirty) it.look();
    dirty.clear();
    keys ??= watch(() => Object.keys(app).filter((key) => isOfGame(key) && !LISTS.includes(key as never)));
    for (const key of keys.node) if (!fields.has(key)) fields.set(key, watch((was) => readTop(app, key, was)));
    for (const [key, it] of fields) if (!keys.node.includes(key)) { it.stop(); fields.delete(key); }

    const last = steps[now]?.tree, tree: Tree = {}, seen = new Set<Choice>();
    for (const [key, it] of fields) if (it.node !== undefined) tree[key] = it.node;
    for (const name of LISTS) {
        const at = lists[name] ??= { list: watch(() => [...(app[name] ?? [])]), rows: new Map(), tree: [] };
        const rows: Row[] = at.list.node;
        for (const [row, { own, cards }] of at.rows) if (!rows.includes(row)) { own.stop(); cards.stop(); at.rows.delete(row); }
        const next: Tree[] = [];
        for (const row of rows) {
            const it = at.rows.get(row) ?? { own: watch((was) => readRow(row, was)), cards: watch(() => [...(row.objects ?? [])]), tree: undefined };
            at.rows.set(row, it);
            const objects = it.cards.node.map((card: Choice) => {
                seen.add(card);
                if (!cards.has(card)) cards.set(card, watch((was) => read(card, was)));
                return cards.get(card)!.node;
            });
            if (!it.tree || it.tree.own !== it.own.node || !same(it.tree.node.objects, objects)) it.tree = { own: it.own.node, node: { ...it.own.node, objects } };
            if (!isCopy(row)) next.push(it.tree.node);
        }
        if (!same(at.tree, next)) at.tree = next;
        tree[name] = at.tree;
    }
    for (const [card, it] of cards) if (!seen.has(card)) { it.stop(); cards.delete(card); }
    const names = Object.keys(tree);
    return last && names.length === Object.keys(last).length && names.every((key) => tree[key] === last[key]) ? last : tree;
}
function stopWatching() {
    for (const it of [keys, ...fields.values(), ...cards.values(), ...LISTS.flatMap((name) => { const at = lists[name]; return at ? [at.list, ...[...at.rows.values()].flatMap((x) => [x.own, x.cards])] : []; })]) it?.stop();
    keys = undefined;
    fields.clear();
    cards.clear();
    dirty.clear();
    for (const name of LISTS) delete lists[name];
}

// When a step is over. A press of the mouse is one gesture until it is let go; writing is one until the field is left, inside it the
// browser has its own undo; the rest ends when nothing has changed for a moment.
const MOMENT = 300, SAME_CONTROL = 1500;
let isOn = false, isPressed = false, isTouched = false, isHeld = false, isLoading = false, timer = 0;
let field: Element | undefined; // written in since it got the focus
const isText = (el: unknown): el is HTMLElement => el instanceof HTMLElement && (el.isContentEditable || el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'color', 'button', 'file', 'submit'].includes(el.type));
const isWriting = () => !!field?.isConnected && document.activeElement === field;
function wait() {
    if (!isOn || isLoading) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (isPressed || isWriting()) return; keep(); }, MOMENT);
}
/** A font chosen a moment ago is here and moves into the project (embedFont): not an edit, whatever is clicked meanwhile. */
const FONTS = ['customFonts', 'googleFonts'];
const isFontHere = (was: Tree, tree: Tree) => tree.customFonts !== was.customFonts && Object.keys(tree).every((key) => tree[key] === was[key] || FONTS.includes(key))
    && tree.customFonts?.every((address: string) => was.customFonts?.includes(address) || address.startsWith('data:'));
function keep() {
    clearTimeout(timer);
    if (!isOn || isLoading || isRestoring) return;
    if (!steps.length) return begin();
    if (!dirty.size && !ahead) return;
    ahead = undefined;
    const last = steps[now], tree = look();
    if (tree === last.tree) return;
    if (equal(tree, last.tree)) return void (last.tree = tree);
    const at = Date.now(), control = document.activeElement;
    if (isFontHere(last.tree, tree)) return void (last.tree = tree);
    const isLate = !isTouched && isQuiet;
    const by = control instanceof HTMLInputElement && ['range', 'color'].includes(control.type) ? control : undefined;
    const isMore = by && last.by === by && at - last.at < SAME_CONTROL && now > 0;
    isTouched = false;
    if (isLate || isMore) Object.assign(last, { tree, at: isMore ? at : last.at });
    else {
        isQuiet = false;
        steps.length = now + 1;
        steps.push({ tree, at, by, weight: weight(tree, last.tree) });
        now++;
        let sum = 0, from = steps.length - 1;
        while (from > 0 && steps.length - from < MOST && (sum += steps[from].weight) < HEAVIEST) from--;
        if (from) { steps.splice(0, from); now -= from; }
    }
    show();
}
let isQuiet = true; // after a load, an undo: what changes now is not the author

/** Everything changed so far is a step of its own, now. `isAuthor`: there was no press or key to know it by (tests). */
export function closeStep(isAuthor = false) {
    isTouched ||= isAuthor;
    flushSync();
    keep();
}

// Nothing here changes how a card behaves: with these alone the game being played needs no second look.
const PLAIN = /^(title|text|titleText|debugTitle|image|imageLink|textRules|isPrivateStyling|private\w+|editor\w*|customCSS|custom\w*Fonts|googleFonts|styling|textStyles|beforeText|afterText)$/;
function isPlain(cur: Tree, next: Tree): boolean {
    for (const key of new Set([...Object.keys(cur), ...Object.keys(next)])) {
        if (cur[key] === next[key] || equal(cur[key], next[key])) continue;
        if (key === 'rows' || key === 'backpack' || key === 'objects') {
            if (cur[key].length !== next[key].length || !next[key].every((x: Tree, i: number) => x === cur[key][i] || x.id === cur[key][i].id && isPlain(cur[key][i], x))) return false;
        }
        else if (!PLAIN.test(key)) return false;
    }
    return true;
}
/** The project becomes `next`; it is `cur` now. What is taken stays taken: it is let go before and taken again by the rules that are
 *  true then, as when a draft is opened. */
async function restore(cur: Tree, next: Tree) {
    isRestoring = true;
    try {
        const copies = LISTS.some((name) => cur[name] !== next[name] && app[name].some(isCopy));
        let taken = activatedMap.size && (copies || app.bgImageStack || app.bgColorStack || !isPlain(cur, next)) ? getSelectedObjectId() : '';
        const places = taken ? [...activatedMap.keys()].map((id) => [id, choiceMap.get(id)?.choice] as const) : [];
        const forms = taken ? [...app.rows, ...app.backpack].flatMap((row) => [row, ...row.objects]).filter((x) => x.isEditModeOn || x.isSimpleEditMode).map((x) => [x, x.isEditModeOn, x.isSimpleEditMode] as const) : [];
        const { curVolume, isMute } = app;
        if (taken) await cleanActivated(false);
        if (copies) for (const name of LISTS) for (let i = app[name].length - 1; i >= 0; i--) if (isCopy(app[name][i])) app[name].splice(i, 1);
        if (change(app, cur, next) || copies) index();
        for (const font of app.googleFonts) link(font.replace(/ /g, '+'), `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}&display=swap`);
        if (cur.customFonts !== next.customFonts) {
            for (const address of app.customFonts) link(address, address);
            listFonts();
        }
        if ((cur.customCSS ?? '') !== (next.customCSS ?? '')) applyCustomCSS(next.customCSS ?? '');
        if (taken) {
            for (const [id, choice] of places) if (choice && choice.id !== id) taken = taken.split(',').map((one) => one === id || one.startsWith(id + '/') ? choice.id + one.slice(id.length) : one).join(',');
            await loadActivated(taken);
            for (const [x, isEditModeOn, isSimple] of forms) { x.isEditModeOn = isEditModeOn; if (isSimple) x.isSimpleEditMode = isSimple; }
            Object.assign(app, { curVolume, isMute });
        }
        flushSync();
    } finally {
        isRestoring = false;
    }
}
function link(id: string, href: string) {
    if (!document.getElementById(id)) document.head.append(Object.assign(document.createElement('link'), { id, rel: 'stylesheet', crossOrigin: 'anonymous', href }));
}

/** Only what differs is written: every reader of a map would run again. */
function follow<T>(map: Map<string, T>, items: Iterable<[string, T]>, isSame = (a: T, b: T) => a === b) {
    const want = new Map(items);
    for (const id of [...map.keys()]) if (!want.has(id)) map.delete(id);
    for (const [id, item] of want) if (!map.has(id) || !isSame(map.get(id)!, item)) map.set(id, item);
}
const byId = <T extends { id: string }>(list: T[] | undefined): [string, T][] => (list ?? []).map((x) => [x.id, x]);
/** Lookup maps and numbers after rows, cards, points… came or left. The ids are those the project had. */
function index() {
    const rows = [...app.rows, ...app.backpack], places: [string, { choice: Choice | SelectableAddon; row: Row }][] = [], scores = new Set<string>();
    for (const list of [app.rows, app.backpack]) list.forEach((row, i) => { if (row.index !== i) row.index = i; });
    for (const row of rows) {
        if (row.objects.some((x, i) => x.index !== i)) renumber(row.objects);
        for (const choice of row.objects) for (const it of [choice, ...choice.addons ?? []]) {
            if (it !== choice && !it.isSelectable) continue;
            places.push([it.id, { choice: it as Choice, row }]);
            for (const score of (it as Choice).scores ?? []) scores.add(score.idx);
        }
    }
    follow(rowMap, byId(rows));
    follow(choiceMap, places as never, (a, b) => a.choice === b.choice && a.row === b.row);
    follow(pointTypeMap, byId(app.pointTypes));
    follow(groupMap, byId(app.groups));
    follow(wordMap, byId(app.words));
    follow(variableMap, byId(app.variables));
    follow(globalReqMap, byId(app.globalRequirements));
    follow(rowDesignMap, byId(app.rowDesignGroups));
    follow(objectDesignMap, byId(app.objectDesignGroups));
    follow(categoryMap, app.categories.map((x) => [`${x.type}_${x.idx}`, x]));
    for (const sound of app.soundEffects) if (sfxMap.get(sound.id)?.audio !== sound.audio) void loadSfx(sound.id, sound.audio);
    follow(sfxMap, byId(app.soundEffects));
    for (const id of [...scoreSet]) if (!scores.has(id)) scoreSet.delete(id);
    for (const id of scores) scoreSet.add(id);
    for (const map of [activatedMap, tmpActivatedMap]) for (const id of [...map.keys()]) if (![choiceMap, rowMap, variableMap].some((x) => x.has(id))) map.delete(id);
}

let busy: Promise<void> | undefined;
/** `isCut`: what was after that step is gone, it cannot be done again. */
function goTo(to: (at: number) => number, word?: string, isCut = false): Promise<void> {
    const go = async () => {
        if (!isOn || isLoading) return;
        closeStep();
        const from = now, at = to(now);
        if (at === from || !steps[at]) return;
        const cur = steps[from].tree, next = steps[at].tree;
        now = at;
        if (isCut) steps.length = now + 1;
        isQuiet = true;
        isTouched = false;
        await restore(cur, next);
        steps[now].tree = look(); // what the project is now, whatever it was meant to be
        show();
        if (!word) return;
        const [older, newer] = at < from ? [next, cur] : [cur, next];
        showSnack(`${word}: ${tell(older, newer)}`);
        whereIs(older, newer, next);
    };
    const run: Promise<void> = (busy ? busy.then(go) : go()).finally(() => { if (busy === run) busy = undefined; });
    return busy = run;
}
export const undo = () => goTo((at) => at - 1, 'Undone');
export const redo = () => goTo((at) => at + 1, 'Redone');

/** The step reached now. For what is one step in many parts, with a way back out of it: a picture dropped and then cut. */
export function mark() {
    keep();
    return steps[now];
}
export const undoTo = (step: Step | undefined) => goTo((at) => { const to = step ? steps.indexOf(step) : -1; return to < 0 || to > at ? at : to; }, undefined, true);
/** Everything after that step becomes one step. */
export function joinSteps(step: Step | undefined) {
    closeStep();
    const at = step ? steps.indexOf(step) : -1;
    if (at < 0 || now - at < 2) return;
    const gone = steps.splice(at + 1, now - at - 1);
    now = at + 1;
    steps[now].weight += gone.reduce((sum, x) => sum + x.weight, 0);
    show();
}
/** Takes back what the gesture has changed so far (Escape while dragging). */
export function dropStep() {
    isPressed = false;
    const before = steps[now];
    closeStep();
    return undoTo(before);
}
/** While a window has a way back of its own. Returns how to end it. */
export function holdUndo() {
    isHeld = true;
    return () => { isHeld = false; };
}

/** The project as it stands is where the history begins. */
export function forgetSteps() {
    clearTimeout(timer);
    ahead = undefined;
    stopWatching();
    steps = [];
    now = 0;
    isLoading = false;
    show();
    // Everything is read once, when there is a moment for it: at the latest before the next edit.
    if (isOn) timer = window.setTimeout(keep, MOMENT);
}
function begin() {
    steps = [{ tree: start = look(), at: Date.now(), weight: 0 }];
    isQuiet = true;
    isTouched = false;
    show();
}
/** Another project is being loaded: until forgetSteps nothing is an edit. */
export function pauseHistory() {
    clearTimeout(timer);
    stopWatching();
    steps = [];
    now = 0;
    isLoading = true;
}
/** What the versions compare (versions.ts); nothing while there is no history. */
export function treeNow(): Tree {
    if (!isOn || isLoading || isRestoring) return undefined;
    if (steps.length && dirty.size) return ahead = look(); // a save in the middle of a gesture does not cut it in two
    keep();
    return ahead ?? steps[now]?.tree;
}
export const treeAtStart = (): Tree => start;

/** Returns how to stop. */
export function watchHistory() {
    isOn = true;
    // Back from the player's view: the same project goes on with its steps.
    const tree = steps.length && look();
    if (tree && equal(tree, steps[now].tree)) steps[now].tree = tree;
    else forgetSteps();

    const down = () => {
        // A press that ends the writing: what the field still does then belongs to it (left).
        if (!isWriting()) keep();
        isPressed = isTouched = true;
    };
    const up = () => { isPressed = false; if (dirty.size) wait(); };
    const left = () => { if (field) setTimeout(() => { if (isWriting()) return; field = undefined; keep(); }); };
    const written = (e: Event) => { isTouched = true; if (isText(e.target)) field = e.target; };
    const pressed = (e: KeyboardEvent) => {
        if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) return;
        const isUndo = (e.ctrlKey || e.metaKey) && !e.altKey && (e.code === 'KeyZ' || e.code === 'KeyY' && !e.shiftKey);
        if (!isUndo) {
            if (!isWriting() && !isPressed) keep();
            isTouched = true;
            return;
        }
        if (isHeld || isWriting()) return;
        e.preventDefault();
        e.stopPropagation();
        const active = document.activeElement;
        if (isText(active) && active.isContentEditable) active.blur(); // it would go on showing the old text
        void (e.code === 'KeyY' || e.shiftKey ? redo() : undo());
    };
    const acted = () => { isTouched = true; };
    const on: [string, (e: never) => void][] = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['dragend', up], ['focusout', left], ['input', written], ['keydown', pressed], ['drop', up], ['drop', acted], ['paste', acted], ['change', acted]];
    for (const [type, does] of on) addEventListener(type, does as EventListener, true);
    return () => {
        for (const [type, does] of on) removeEventListener(type, does as EventListener, true);
        keep();
        clearTimeout(timer);
        stopWatching();
        isOn = false;
    };
}
