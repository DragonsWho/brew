// Adding, moving and removing rows and choices: the only place that keeps ids, lookup maps, group lists and
// indexes in step with app.rows / app.backpack. Always works on the element inside the project (the reactive one),
// never on the plain copy that was inserted.

import { app, activatedMap, choiceMap, groupMap, objectDesignMap, pointTypeMap, rowDesignMap, rowMap, scoreSet, tmpActivatedMap } from '$core/store/state/app.svelte';
import { checkDupId, generateId } from '$core/store/text/labels';
import { selectableAddonItems } from '$core/store/state/styling-defaults';
import { deleteDiscount } from '$core/store/engine/discount';
import { rounded } from '$core/store/engine/recalculate';
import { isCounted } from '$core/store/engine/targets';
import { renameRefs } from './refs';
import type { Addon, Choice, PointType, Row, Score, SelectableAddon } from '$core/store/types';

type Kind = 'row' | 'choice' | 'addon';
/** Gives the id of an added element; the default is a new random one, an import keeps the old one if it is free. */
export type NewId = (old: string, kind: Kind) => string;
export const randomId: NewId = (_old, kind) => generateId(0, kind === 'row' ? app.rowIdLength : app.objectIdLength, kind);

export const copyOf = <T>(value: T): T => JSON.parse(JSON.stringify(value));

export function renumber(list: { index: number }[], from = 0) {
    for (let i = from; i < list.length; i++) list[i].index = i;
}

export const add = (list: string[] | undefined, id: string) => { if (list && !list.includes(id)) list.push(id); };
export const drop = (list: string[] | undefined, id: string) => {
    const i = list ? list.indexOf(id) : -1;
    if (i !== -1) list!.splice(i, 1);
};

// Group lists. A design group keeps the backpack's rows and choices apart from the page's.
function linkChoice(choice: Choice | SelectableAddon, row: Row) {
    for (const id of choice.groups ?? []) add(groupMap.get(id)?.elements, choice.id);
    for (const id of (choice as Choice).objectDesignGroups ?? []) {
        add(objectDesignMap.get(id)?.[row.isBackpack ? 'backpackElements' : 'elements'], choice.id);
    }
}
function unlinkChoice(choice: Choice | SelectableAddon) {
    for (const id of choice.groups ?? []) drop(groupMap.get(id)?.elements, choice.id);
    for (const id of (choice as Choice).objectDesignGroups ?? []) {
        drop(objectDesignMap.get(id)?.elements, choice.id);
        drop(objectDesignMap.get(id)?.backpackElements, choice.id);
    }
}

type GroupKind = 'groups' | 'objectDesignGroups';
const members = (obj: Choice | SelectableAddon, kind: GroupKind, id: string) => kind === 'groups' ? groupMap.get(id)?.elements
    : objectDesignMap.get(id)?.[choiceMap.get(obj.id)?.row.isBackpack ? 'backpackElements' : 'elements'];

/** The group's list follows a choice that takes, or gives up, the group `id`. */
export const joined = (obj: Choice | SelectableAddon, kind: GroupKind, id: string) => add(members(obj, kind, id), obj.id);
export const left = (obj: Choice | SelectableAddon, kind: GroupKind, id: string) => drop(members(obj, kind, id), obj.id);

/** Adds a group, or an empty place to pick one in. */
export function joinGroup(obj: Choice | SelectableAddon, kind: GroupKind, id = '') {
    obj[kind] ??= [];
    (obj[kind] as string[]).push(id);
    if (id) joined(obj, kind, id);
}
export function leaveGroup(obj: Choice | SelectableAddon, kind: GroupKind, at: number) {
    const list = obj[kind] as string[];
    const [id] = list.splice(at, 1);
    if (!list.includes(id)) left(obj, kind, id);
}

/** A score with the author's defaults. */
export function addScore(obj: Choice | SelectableAddon) {
    obj.scores ??= [];
    obj.scores.push({
        idx: generateId(0, 5, 's'),
        id: '',
        value: 0,
        type: '',
        requireds: [],
        beforeText: app.defaultBeforePoint,
        afterText: app.defaultAfterPoint,
        showScore: app.defaultUseShowScore
    });
    scoreSet.add(obj.scores[obj.scores.length - 1].idx);
}
const nameOf = (point: PointType) => point.name.trim() || 'points';
/** The words around a new price. An amount given instead of taken does not say "Cost:". */
export function wordsOf(point: PointType, isGain: boolean) {
    const own = point.useScoreText;
    const before = own ? point.scoreBeforeText ?? '' : point.plussOrMinusAdded ? '' : app.defaultBeforePoint;
    return [isGain && before && before === app.defaultBeforePoint ? 'Gain:' : before, own ? point.scoreAfterText ?? '' : nameOf(point)];
}

/** A new point type; the first one is simply "Points". */
export function addPoint(): PointType {
    const id = generateId(0, 4, 'point');
    const names = new Set(app.pointTypes.map(({ name }) => name));
    let name = 'Points';
    for (let n = 2; names.has(name); n++) name = `Points ${n}`;
    app.pointTypes.push({ id, name, startingSum: 0, initValue: 0, activatedId: '', beforeText: `${name}:`, afterText: '', category: -1 });
    const point = app.pointTypes[app.pointTypes.length - 1];
    pointTypeMap.set(id, point);
    return point;
}
/** Another place for a point type: the order of app.pointTypes is the order on the bar, in the lists and in the viewer. */
export function movePoint(point: PointType, to: number) {
    const from = app.pointTypes.indexOf(point);
    to = Math.max(0, Math.min(app.pointTypes.length - 1, to));
    if (from >= 0 && from !== to) app.pointTypes.splice(to, 0, ...app.pointTypes.splice(from, 1));
}
/** Dropped beside another one: before it, or after. */
export function movePointBeside(point: PointType, other: PointType, isAfter: boolean) {
    const from = app.pointTypes.indexOf(point), to = app.pointTypes.indexOf(other) + Number(isAfter);
    movePoint(point, from < to ? to - 1 : to);
}
/** Every price in this point type: the choice or addon and the score. */
export function pricesIn(point: PointType) {
    const result: [Choice | SelectableAddon, Score][] = [];
    for (const row of [...app.rows, ...app.backpack]) for (const choice of row.objects) for (const obj of [choice, ...choice.addons ?? []]) {
        for (const score of (obj as Choice).scores ?? []) if (score.id === point.id) result.push([obj as Choice, score]);
    }
    return result;
}
/** Editing the name and the price words of a point type. What repeats them follows: the bar, and the prices whose words
 *  were not changed by hand. Decided once, when the editing starts: a half-typed or empty word matches too much. */
export function editWords(point: PointType) {
    const isName = (text: string | undefined) => !!text && !!point.name && text.split(point.name).length === 2 && /^[\s:]*$/.test(text.replace(point.name, ''));
    const frame = (text: string) => (name: string) => text.split(oldName).join(name);
    const oldName = point.name;
    const bar = (['beforeText', 'afterText'] as const).filter((key) => isName(point[key])).map((key) => [key, frame(point[key])] as const);
    const afterIsName = !point.useScoreText || point.scoreAfterText === nameOf(point);
    const prices = pricesIn(point).map(([, score]) => {
        const [before, after] = wordsOf(point, score.value < 0);
        return { score, before: score.beforeText === before, after: score.afterText === after };
    });
    function follow() {
        for (const { score, before, after } of prices) {
            const words = wordsOf(point, score.value < 0);
            if (before) score.beforeText = words[0];
            if (after) score.afterText = words[1];
        }
    }
    function setWords(before: string, after: string) {
        Object.assign(point, { useScoreText: true, scoreBeforeText: before, scoreAfterText: after });
        follow();
    }
    return {
        /** False: the author has given the bar a text of its own. */
        barHasName: bar.length > 0 || !point.beforeText && !point.afterText,
        rename(name: string) {
            point.name = name;
            for (const [key, text] of bar) point[key] = text(name);
            if (point.useScoreText && afterIsName) point.scoreAfterText = nameOf(point);
            follow();
        },
        setBefore: (text: string) => setWords(text, wordsOf(point, false)[1]),
        setAfter: (text: string) => setWords(wordsOf(point, false)[0], text),
    };
}
/** What the game starts with; what the choices selected right now have changed stays. */
export function setStart(point: PointType, value: number) {
    point.startingSum += value - (point.initValue ?? point.startingSum);
    point.initValue = value;
}
export function removePoint(point: PointType) {
    for (const [obj, score] of pricesIn(point)) removeScore(obj, obj.scores.indexOf(score));
    app.pointTypes.splice(app.pointTypes.indexOf(point), 1);
    pointTypeMap.delete(point.id);
}

type Priced = Choice | SelectableAddon;
/** A price of a selected choice can change with it still selected: the old points go back, the new ones are taken.
 *  Not when a discount works on the price, nor for uses below zero. */
export const canReprice = (obj: Priced, score?: Score) => !obj.isActive || !(score?.discounts?.length || score?.appliedDiscount) && !(isCounted(obj) && obj.multipleUseVariable < 0);
/** How many times a selected choice has paid this price. */
export const timesPaid = (obj: Priced, score: Score) => isCounted(obj) ? (score.isActiveMul ?? []).reduce((sum, isOn, use) => sum + (isOn ? score.multiplyByTimes ? use + 1 : 1 : 0), 0) : Number(!!score.isActive);
function chargeAgain(obj: Priced, score: Score, change: () => void) {
    const times = timesPaid(obj, score);
    const move = (sign: 1 | -1) => {
        const point = pointTypeMap.get(score.id);
        if (point && times) point.startingSum += sign * times * rounded(point, score.value);
    };
    move(1);
    change();
    move(-1);
    delete score.paid; // it is the new price now
}
export const repriceScore = (obj: Priced, score: Score, value: number, pointId?: string) => chargeAgain(obj, score, () => changePrice(score, value, pointId));
/** A form has written fields of a price: a new amount or point type goes through repriceScore, so the words and the points follow. */
export function writePrice(obj: Priced, score: Score, { value, id, ...rest }: Partial<Score>) {
    Object.assign(score, rest);
    if (value !== undefined || id !== undefined) repriceScore(obj, score, Number(value ?? score.value), id);
}
export const dropPrice = (obj: Priced, score: Score) => {
    chargeAgain(obj, score, () => { score.value = 0; });
    removeScore(obj, obj.scores.indexOf(score));
};
/** addPrice for a choice that may be selected: it takes the points at once. */
export function putPrice(obj: Priced, pointId: string | undefined, value: number) {
    const score = addPrice(obj, pointId, 0);
    if (obj.isActive) {
        if (isCounted(obj)) score.isActiveMul = Array(Math.max(0, obj.multipleUseVariable)).fill(true);
        else score.isActive = true;
    }
    repriceScore(obj, score, value);
    return score;
}
/** A price from the shelf or from another card, as it was there. */
export function addCopiedPrice(obj: Priced, source: Score) {
    const score = putPrice(obj, source.id, 0), { idx, isActive, isActiveMul } = score, { value } = source;
    Object.assign(score, copyOf(source), { idx, isActive, isActiveMul, paid: undefined, value: 0 });
    delete score.paid;
    for (const key of ['isActive', 'isActiveMul'] as const) if (score[key] === undefined) delete score[key];
    // What is drawn or calculated comes when the card is taken the next time.
    if (score.isRandom || score.useExpression) { delete score.isActive; delete score.isActiveMul; score.value = value; }
    else repriceScore(obj, score, value);
    return score;
}

/** A price on a card: `value` is what the choice takes, below 0 what it gives. */
export function addPrice(obj: Choice | SelectableAddon, pointId: string | undefined, value: number): Score {
    const point = pointTypeMap.get(pointId ?? '') ?? app.pointTypes[0] ?? addPoint();
    addScore(obj);
    const score = obj.scores[obj.scores.length - 1];
    const [beforeText, afterText] = wordsOf(point, value < 0);
    Object.assign(score, { id: point.id, value, beforeText, afterText, showScore: true });
    return score;
}
/** Another amount or point type; the words around it follow unless the author has written own ones. */
export function changePrice(score: Score, value: number, pointId = score.id) {
    const old = pointTypeMap.get(score.id), point = pointTypeMap.get(pointId);
    if (old && point) {
        const before = wordsOf(old, score.value < 0), after = wordsOf(point, value < 0);
        if (score.beforeText === before[0]) score.beforeText = after[0];
        if (score.afterText === before[1]) score.afterText = after[1];
    }
    score.id = pointId;
    score.value = point?.allowFloat ? value : Math.trunc(value);
}
export function removeScore(obj: Choice | SelectableAddon, at: number) {
    const [score] = obj.scores.splice(at, 1);
    scoreSet.delete(score.idx);
}

/** New score ids; nothing of a play-through stays on the scores. */
export function resetScores(scores: Score[] | undefined) {
    for (const score of scores ?? []) {
        score.idx = generateId(0, 5, 's');
        scoreSet.add(score.idx);
        delete score.isActive;
        delete score.isActiveMul;
        delete score.isActiveMulMinus;
        delete score.setValue;
        delete score.paid;
        deleteDiscount(score);
    }
}

function clearPlay(obj: Choice | SelectableAddon) {
    obj.isActive = false;
    delete obj.forcedActivated;
    delete obj.appliedDisChoices;
    if (obj.multipleUseVariable) obj.multipleUseVariable = 0;
    resetScores(obj.scores);
    if (obj.backpackBtnRequirement) {
        if (typeof app.hideBackpackBtn !== 'undefined') app.hideBackpackBtn += 1;
        else delete obj.backpackBtnRequirement;
    }
}

/** Points the lookup maps at the choice and its addons (call after the choice changed its row). */
export function indexChoice(choice: Choice, row: Row) {
    choiceMap.set(choice.id, { choice, row });
    for (const addon of choice.addons ?? []) {
        if (addon.isSelectable) choiceMap.set(addon.id, { choice: addon as SelectableAddon, row });
    }
}

function adoptAddon(addon: Addon, parentId: string, row: Row, newId: NewId) {
    addon.parentId = parentId;
    if (!addon.isSelectable) return;
    addon.id = newId(addon.id, 'addon');
    clearPlay(addon as SelectableAddon);
    choiceMap.set(addon.id, { choice: addon as SelectableAddon, row });
    linkChoice(addon as SelectableAddon, row);
}

function adoptChoice(choice: Choice, row: Row, newId: NewId) {
    choice.id = newId(choice.id, 'choice');
    clearPlay(choice);
    choiceMap.set(choice.id, { choice, row });
    linkChoice(choice, row);
    for (const addon of choice.addons ?? []) adoptAddon(addon, choice.id, row, newId);
}

/** Puts a copy of `source` into the row at `at` (default: the end) as a new, not chosen choice. */
export function insertChoice(row: Row, source: Choice, at = row.objects.length, newId = randomId): Choice {
    row.objects.splice(at, 0, copyOf(source));
    renumber(row.objects, at);
    adoptChoice(row.objects[at], row, newId);
    return row.objects[at];
}

/** Adds copies of addons to the end of the choice. */
export function insertAddons(row: Row, choice: Choice, sources: Addon[], newId = randomId): Addon[] {
    choice.addons ??= [];
    const from = choice.addons.length;
    for (const source of sources) {
        choice.addons.push(copyOf(source));
        adoptAddon(choice.addons[choice.addons.length - 1], choice.id, row, newId);
    }
    return choice.addons.slice(from);
}

/** Puts a copy of `source` into app.rows or app.backpack at `at` (default: the end). */
export function insertRow(list: Row[], source: Row, at = list.length, newId = randomId): Row {
    list.splice(at, 0, copyOf(source));
    renumber(list, at);
    const row = list[at];
    row.id = newId(row.id, 'row');
    if (list === app.backpack) row.isBackpack = true;
    else delete row.isBackpack;
    row.currentChoices = 0;
    rowMap.set(row.id, row);
    for (const id of row.groups ?? []) add(groupMap.get(id)?.rowElements, row.id);
    for (const id of row.rowDesignGroups ?? []) {
        add(rowDesignMap.get(id)?.[row.isBackpack ? 'backpackElements' : 'elements'], row.id);
    }
    renumber(row.objects);
    for (const choice of row.objects) adoptChoice(choice, row, newId);
    return row;
}

/** Takes a choice or addon out of the maps, group lists and counters. */
export function forget(obj: Choice | SelectableAddon) {
    if (obj.backpackBtnRequirement) {
        if (obj.isActive && app.btnBackpackIsOn) app.btnBackpackIsOn -= 1;
        if (app.hideBackpackBtn) app.hideBackpackBtn -= 1;
    }
    if (obj.showAllAddons && obj.isActive && app.showAllAddons) app.showAllAddons -= 1;
    for (const score of obj.scores ?? []) scoreSet.delete(score.idx);
    unlinkChoice(obj);
    activatedMap.delete(obj.id);
    tmpActivatedMap.delete(obj.id);
    choiceMap.delete(obj.id);
}

function forgetChoice(choice: Choice) {
    forget(choice);
    for (const addon of choice.addons ?? []) if (addon.isSelectable) forget(addon as SelectableAddon);
}

export function addAddon(choice: Choice): Addon {
    choice.addons ??= [];
    if (!choice.addonJustify) choice.addonJustify = app.defaultAddonJustify;
    if (!choice.useSeperateAddon) choice.useSeperateAddon = app.defaultUseSeperateAddon;
    choice.addons.push({
        id: '', title: app.defaultAddonTitle, text: app.defaultAddonText, template: app.defaultAddonTemplate, addonWidth: app.defaultAddonWidth,
        image: '', requireds: [], parentId: choice.id,
        ...(app.defaultUseShowAddon && { showAddon: true }),
        ...(app.defaultUseHideAddon && { hideAddon: true }),
    });
    return choice.addons.at(-1)!;
}
/** After `isSelectable` was changed: a part that can be taken has an id and prices, another one has not. */
export function setSelectable(choice: Choice, addon: Addon | SelectableAddon, row: Row) {
    if (addon.isSelectable) {
        addon.id = generateId(0, app.objectIdLength, 'addon');
        addon.scores = [];
        choiceMap.set(addon.id, { choice: choice.addons[choice.addons.indexOf(addon)] as SelectableAddon, row });
    } else {
        forget(addon as Addon as SelectableAddon);
        for (const item of selectableAddonItems) delete addon[item];
        addon.id = '';
        if (!choice.addons.some((a) => a.isSelectable)) delete choice.deselectWhenNoAddon;
    }
}
export function removeAddon(choice: Choice, at: number) {
    const [addon] = choice.addons.splice(at, 1);
    if (addon.isSelectable) forget(addon as SelectableAddon);
    if (!choice.addons.some((a) => a.isSelectable)) delete choice.deselectWhenNoAddon;
}

export function removeChoice(row: Row, at: number) {
    forgetChoice(row.objects[at]);
    row.objects.splice(at, 1);
    renumber(row.objects, at);
}

export function removeRow(list: Row[], at: number) {
    const row = list[at];
    for (const choice of row.objects) forgetChoice(choice);
    for (const id of row.groups ?? []) drop(groupMap.get(id)?.rowElements, row.id);
    for (const id of row.rowDesignGroups ?? []) {
        drop(rowDesignMap.get(id)?.elements, row.id);
        drop(rowDesignMap.get(id)?.backpackElements, row.id);
    }
    rowMap.delete(row.id);
    list.splice(at, 1);
    renumber(list, at);
}

/** Moves choices [from, from + count) to `at` of a row (counted without them; default: the end); they keep ids and state. */
export function moveChoices(row: Row, from: number, count: number, target: Row, at?: number): Choice[] {
    const taken = row.objects.splice(from, count);
    const to = at ?? target.objects.length;
    target.objects.splice(to, 0, ...taken);
    renumber(row.objects);
    if (row === target) return taken;
    renumber(target.objects, to);
    const moved = target.objects.slice(to, to + count);
    for (const choice of moved) indexChoice(choice, target);
    return moved;
}

const swap = (list: string[] | undefined, from: string, to: string) => {
    const i = list ? list.indexOf(from) : -1;
    if (i !== -1) list![i] = to;
};

// The maps and group lists follow a new id; other references are the caller's (renameRefs, one walk for many ids).
export function setChoiceId(choice: Choice | SelectableAddon, row: Row, from: string, id: string) {
    choice.id = id;
    choiceMap.set(id, { choice, row });
    choiceMap.delete(from);
    for (const map of [activatedMap, tmpActivatedMap]) {
        const active = map.get(from);
        if (active) { map.set(id, active); map.delete(from); }
    }
    for (const group of app.groups) swap(group.elements, from, id);
    for (const group of app.objectDesignGroups ?? []) { swap(group.elements, from, id); swap(group.backpackElements, from, id); }
    for (const addon of (choice as Choice).addons ?? []) addon.parentId = id;
}
export function setRowId(row: Row, from: string, id: string) {
    row.id = id;
    rowMap.set(id, row);
    rowMap.delete(from);
    for (const group of app.groups) swap(group.rowElements, from, id);
    for (const group of app.rowDesignGroups ?? []) { swap(group.elements, from, id); swap(group.backpackElements, from, id); }
}

/** The author typed another id for an element that was `from`: a free one is taken and every reference follows. */
export function commitChoiceId(choice: Choice | SelectableAddon, row: Row, from: string) {
    if (choice.id === '') choice.id = from;
    if (choice.id === from) return;
    setChoiceId(choice, row, from, checkDupId(choice.id, choiceMap));
    renameRefs(app, { choice: new Map([[from, choice.id]]) });
}
export function commitRowId(row: Row, from: string) {
    if (row.id === '') row.id = from;
    if (row.id === from) return;
    setRowId(row, from, checkDupId(row.id, rowMap));
    renameRefs(app, { row: new Map([[from, row.id]]) });
}
