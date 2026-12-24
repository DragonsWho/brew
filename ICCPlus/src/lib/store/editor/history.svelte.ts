// Ctrl+Z for everything (docs/history.md). Nobody has to tell of an edit: each card, each row and each field of app is watched by an
// effect of its own that only notes "changed". When the author's gesture is over, what was noted is read again and the project as it is
// now becomes a step, a tree (tree.ts) that shares everything unchanged with the one before.
import { t } from './words.svelte';
import { flushSync, untrack } from 'svelte';
import { app, activatedMap, choiceMap, globalReqMap, groupMap, objectDesignMap, pointTypeMap, rowDesignMap, rowMap, scoreSet, sfxMap, tmpActivatedMap, variableMap, wordMap } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { loadActivated } from '$core/store/engine/load-build';
import { loadSfx } from '$core/store/media/sfx';
import { applyCustomCSS } from '$core/store/styling/styling';
import { talks } from '$core/store/engine/talk';
import { getSelectedObjectId } from '$core/store/text/labels';
import type { Choice, Row, SelectableAddon } from '$core/store/types';
import { listFonts } from './fonts';
import { isCopy, LISTS, matters, onlyEdit, onlyPrices, playNow, putCopies, putPlay, takeCopies, type Play } from './kept-play';
import { renumber } from './objects';
import { categoryMap } from './state.svelte';
import { isKey } from '$lib/creator/lab/keys.svelte';
import { change, equal, isOfGame, read, readRow, readTop, weight, type Tree } from './tree';
import { showSnack } from './ui-misc';
import { tell, whereIs } from './what-changed';

type Step = { tree: Tree; at: number; weight: number; /** The slider or color field that made it. */ by?: Element;
    /** The game being played on either side of the step (kept-play.ts); none: nothing was taken. */ before?: Play; after?: Play };
const MOST = 200, HEAVIEST = 250e6; // steps; letters kept only for steps, pictures above all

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

/** The tree of the project as it is now. */
const look = () => untrack(readAll);
function readAll(): Tree {
    for (const it of dirty) if (it !== played) { it.look(); dirty.delete(it); }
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
// The game being played now. Read when something was played, so before the next edit; the same object as long as it is the same play.
let play: Play | undefined, played: Watch | undefined;
const lookAtPlay = () => untrack(() => {
    if (played) { played.look(); dirty.delete(played); }
    else played = watch(() => [[...activatedMap], [...tmpActivatedMap], [...talks], app.pointTypes.map((x) => x.startingSum), app.words.map((x) => x.replaceText)]);
});
const isPlayed = () => !!played && dirty.has(played);
function readPlay(tree: Tree) {
    lookAtPlay();
    const next = play || activatedMap.size || tmpActivatedMap.size ? untrack(() => playNow(tree)) : undefined;
    if (next && !next.taken.length && !next.waiting.length) return play = undefined;
    return play = play && next && equal(play, next) ? play : next;
}
const takenIn = (at: Play | undefined) => new Set((at?.taken ?? []).map(([id]: Tree[]) => id));

function stopWatching() {
    played?.stop();
    played = play = undefined;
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
    const hasPlayed = isPlayed(), last = steps[now], tree = look();
    if (tree === last.tree) return void (hasPlayed && readPlay(tree));
    if (equal(tree, last.tree)) { last.tree = tree; if (hasPlayed) readPlay(tree); return; }
    const at = Date.now(), control = document.activeElement;
    if (isFontHere(last.tree, tree)) return void (last.tree = tree);
    const isLate = !isTouched && isQuiet;
    const by = control instanceof HTMLInputElement && ['range', 'color'].includes(control.type) ? control : undefined;
    const isMore = by && last.by === by && at - last.at < SAME_CONTROL && now > 0;
    isTouched = false;
    // Cards that were taken while the edit was made: the play before it is not known.
    let before = play;
    const after = readPlay(tree), had = takenIn(before);
    if (after !== before && [...takenIn(after)].some((id) => !had.has(id))) before = after;
    if (isLate || isMore) Object.assign(last, { tree, at: isMore ? at : last.at, after });
    else {
        isQuiet = false;
        steps.length = now + 1;
        steps.push({ tree, at, by, weight: weight(tree, last.tree), before, after });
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

/** The project becomes `next`; it is `cur` now. The game being played goes on: untouched if nothing taken has to do with the edit; else as
 *  it was on that side of the step (`kept`); else, when it was played on since, what is taken is taken again, by the functions that open a
 *  draft, before and after, and only the difference counts. `lost`: cards that went with the step while they were taken. */
async function restore(cur: Tree, next: Tree, kept: Play | false, lost: Tree[]) {
    isRestoring = true;
    try {
        const isPlayed = !kept && (lost.length > 0 || matters(cur, next));
        const pay = isPlayed && !lost.length ? onlyPrices(cur, next) : undefined, isAgain = isPlayed && !pay;
        let taken = isAgain ? [getSelectedObjectId(), ...lost.map(([id, { multiple }]) => multiple ? `${id}/ON#${multiple}` : id)].filter(Boolean).join(',') : '';
        const places = isAgain ? [...activatedMap.keys()].map((id) => [id, choiceMap.get(id)?.choice] as const) : [];
        const forms = isAgain ? [...app.rows, ...app.backpack].flatMap((row) => [row, ...row.objects]).filter((x) => x.isEditModeOn || x.isSimpleEditMode).map((x) => [x, x.isEditModeOn, x.isSimpleEditMode] as const) : [];
        const { curVolume, isMute } = app;
        // A card that was deleted while taken has left its points behind: then only taking all of it anew is right.
        const played = isAgain && !lost.length ? playNow(cur) : undefined;
        if (played) await loadActivated(taken);
        const before = played && playNow(cur);
        if (isAgain) await cleanActivated(false);
        const copies = kept || isAgain || LISTS.some((name) => cur[name] !== next[name]) ? takeCopies() : [];
        const isMoved = change(app, cur, next);
        pay?.();
        if (kept) putPlay(kept, next);
        else if (!isAgain) putCopies(copies);
        if (isMoved || copies.length || kept && kept.copies.length) index();
        for (const font of app.googleFonts) link(font.replace(/ /g, '+'), `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}&display=swap`);
        if (cur.customFonts !== next.customFonts) {
            for (const address of app.customFonts) link(address, address);
            listFonts();
        }
        if ((cur.customCSS ?? '') !== (next.customCSS ?? '')) applyCustomCSS(next.customCSS ?? '');
        if (isAgain) {
            const renamed = new Map(places.flatMap(([id, choice]) => choice && choice.id !== id ? [[id, choice.id]] : []));
            for (const [id, to] of renamed) taken = taken.split(',').map((one) => one === id || one.startsWith(id + '/') ? to + one.slice(id.length) : one).join(',');
            await loadActivated(taken);
            if (played && before && !renamed.size) {
                const after = playNow(next);
                takeCopies();
                putPlay(onlyEdit(played, before, after), next);
                index();
            }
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
        // Through the steps between, as long as it is the play each of them was left with.
        let kept: Play | undefined | false = play;
        for (let i = from; kept !== false && i !== at; i += Math.sign(at - from)) {
            const [here, there] = at < from ? [steps[i].after, steps[i].before] : [steps[i + 1].before, steps[i + 1].after];
            kept = here === kept ? there : false;
        }
        const was = play, left = steps[from], isStill = new Set(left.after?.taken.map(([id]) => id));
        const lost = at === from - 1 && !kept ? (left.before?.taken ?? []).filter(([id]) => !isStill.has(id) && !choiceMap.has(id) && !rowMap.has(id)) : [];
        now = at;
        if (isCut) steps.length = now + 1;
        isQuiet = true;
        isTouched = false;
        await restore(cur, next, kept ?? false, lost);
        steps[now].tree = look(); // what the project is now, whatever it was meant to be
        readPlay(steps[now].tree);
        if (at === from - 1 && steps[from]) Object.assign(steps[from], { before: play, after: was });
        if (at === from + 1) Object.assign(steps[at], { before: was, after: play });
        show();
        if (!word) return;
        const [older, newer] = at < from ? [next, cur] : [cur, next];
        showSnack(`${t(word)}: ${tell(older, newer)}`);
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
    steps[now].before = gone[0].before;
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
    readPlay(start);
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
/** What play is compared with; in the player's view nothing is edited, so the last known state holds. */
export const unplayedTree = (): Tree => treeNow() ?? steps[now]?.tree;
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
        const isForth = isKey(e, 'redo');
        if (!isForth && !isKey(e, 'undo')) {
            if (!isWriting() && !isPressed) keep();
            isTouched = true;
            return;
        }
        if (isHeld || isWriting()) return;
        e.preventDefault();
        e.stopPropagation();
        const active = document.activeElement;
        if (isText(active) && active.isContentEditable) active.blur(); // it would go on showing the old text
        void (isForth ? redo() : undo());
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
