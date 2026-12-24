// Requirements as the author thinks of them: needs these, any of these, not with those, so many points, so many taken.
// 95 % of the rows, choices and prices with requirements in real games are nothing but these (146 games, 36 380 lists).
// Everything else keeps its own form (EditRequired.svelte) and is shown as a sentence.

import { t } from './words.svelte';
import { app, choiceMap, groupMap } from '$core/store/state/app.svelte';
import { NUMBER } from '$core/store/constants';
import { getReqText } from '$core/store/text/labels';
import type { Addon, Choice, GlobalRequirement, Requireds, Row, Score } from '$core/store/types';

export type Target = Row | Choice | Addon | Score | GlobalRequirement;
export const isScore = (data: object): data is Score => 'idx' in data && 'value' in data;
export const isRow = (data: object): data is Row => 'objects' in data;
/** A shared requirement: a list with a name, used by others. */
export const isShared = (data: object): data is GlobalRequirement => !('title' in data) && !isScore(data);
/** A choice or an addon that can be selected: others can name it. */
export const isTakeable = (data: Target): data is Choice => !isRow(data) && !isScore(data) && !isShared(data) && (!('parentId' in data) || !!(data as Addon).isSelectable);

export function newRequirement(type: string, more: Partial<Requireds> = {}): Requireds {
    return {
        required: true, requireds: [], orRequired: type === 'word' ? [{ req: '' }] : [], orRequireds: [], id: '', type,
        reqId: '', reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: isWritten(), operator: '',
        afterText: app.defaultAfterReq, beforeText: app.defaultBeforeReq, orNum: 1, selNum: 1, selFromOperators: '1',
        cmpType: undefined, more: [], ...more,
    };
}

/** Is a new requirement written on the card? As the author has set in Defaults, else yes unless the game keeps some to itself. */
export const isWritten = () => app.defaultUseShowReq || !app.rows.some((row) => row.objects.some((choice) => choice.requireds.some((req) => !req.showRequired)));

const isPlain = (req: Requireds) => !req.requireds?.length && !req.more?.length;
const isNumber = (req: Requireds) => !req.more?.length && req.required && !req.cmpType;
const COUNTS = ['selFromRows', 'selFromGroups', 'selFromWhole'];
export const idOf = (req: Requireds) => req.reqId.split('/ON#')[0];

/** `when`: one choice that counts only while others are taken. The others may have such a condition too. */
export type Rules = Record<'needs' | 'not' | 'any' | 'points' | 'counts' | 'when' | 'other', Requireds[]>;
export type Kind = keyof Rules;
export function kindOf(req: Requireds): Kind {
    if (req.type === 'id' && !req.more?.length) return req.requireds?.length ? 'when' : req.required ? 'needs' : 'not';
    const size = req.orRequireds?.length ?? 0, orNum = Number(req.orNum ?? 1);
    return req.type === 'or' && !req.more?.length && orNum >= 1 && orNum <= size ? 'any'
        : req.type === 'points' && isNumber(req) ? 'points'
        : COUNTS.includes(req.type) && isNumber(req) ? 'counts' : 'other';
}
export function sortRules(list: Requireds[]): Rules {
    const rules: Rules = { needs: [], not: [], any: [], points: [], counts: [], when: [], other: [] };
    for (const req of list) rules[kindOf(req)].push(req);
    return rules;
}

// ---- groups: some of several, one inside another ----
// The engine counts those that hold (required) or those that do not (not required) and wants at least orNum of them.
export type Mode = 'any' | 'all' | 'none' | `least ${number}` | `most ${number}`;
export function modeOf({ required, orNum = 1, orRequireds = [] }: Requireds): Mode {
    const size = orRequireds.length, least = Number(orNum), most = size - least;
    if (required) return least <= 1 ? 'any' : least >= size ? 'all' : `least ${least}`;
    return most <= 0 ? 'none' : `most ${most}`;
}
export function setMode(req: Requireds, mode: Mode) {
    const size = req.orRequireds!.length, number = Number(mode.split(' ')[1]);
    req.required = !(mode === 'none' || mode.startsWith('most'));
    req.orNum = mode === 'any' ? 1 : mode === 'all' || mode === 'none' ? size : req.required ? number : size - number;
}
/** All that make sense for so many. */
export const modesFor = (size: number): Mode[] => {
    const between = Array.from({ length: Math.max(0, size - 2) }, (_, i) => i + 2);
    return ['any', 'all', ...between.map((n) => `least ${n}` as Mode), ...(size > 1 ? [1, ...between] : []).map((n) => `most ${n}` as Mode), 'none'];
};
export const modeText = (mode: Mode) => ({ any: 'Any of', all: 'All of', none: 'None of' })[mode as string] ?? mode.replace('least', 'At least').replace('most', 'At most') + ' of';
/** For the editor; `modeText` can become words of the game. */
export function modeName(mode: Mode) {
    const [kind, number] = mode.split(' ');
    return number ? t(kind === 'least' ? 'At least {} of' : 'At most {} of', number) : t(modeText(mode));
}
/** The number follows when one more or one less is in the group: "all" stays "all". */
function resize(group: Requireds, change: () => void) {
    const mode = modeOf(group), isAlone = group.orRequireds!.length < 2 && group.required;
    change();
    const size = group.orRequireds!.length;
    if (!size) return;
    const [kind, number] = mode.split(' ');
    setMode(group, isAlone ? 'any' : number ? `${kind as 'least'} ${Math.min(Number(number), size)}` : mode);
}
/** The list the requirement stands in, and the group this list belongs to. */
function placeIn(list: Requireds[], req: Requireds, group?: Requireds): { list: Requireds[]; group?: Requireds } | undefined {
    if (list.includes(req)) return { list, group };
    for (const inner of list) {
        const found = inner.type === 'or' && inner.orRequireds && placeIn(inner.orRequireds, req, inner);
        if (found) return found;
    }
}
/** Takes it out; groups that are left empty go too. */
export function takeOut(data: Target, req: Requireds) {
    const place = placeIn(data.requireds, req);
    if (!place) return;
    if (!place.group) return remove(place.list, req);
    if (place.list.length === 1) return takeOut(data, place.group);
    resize(place.group, () => remove(place.list, req));
}
const holds = (group: Requireds, req: Requireds): boolean => group === req || !!group.orRequireds?.some((inner) => holds(inner, req));
/** Drops one requirement on another: into a group, or two become a group. */
export function putTogether(data: Target, req: Requireds, onto: Requireds): Slot | undefined {
    if (holds(req, onto) || !placeIn(data.requireds, req)) return;
    // A ban on both sides cannot be one of several: it would hold on the other card all the time.
    if (kindOf(req) === 'not' && isMutual(data, idOf(req)) && data.requireds.includes(req)) remove(choiceMap.get(idOf(req))!.choice.requireds, naming(choiceMap.get(idOf(req))!.choice.requireds, (data as Choice).id, false));
    if (kindOf(onto) === 'any') {
        if (onto.orRequireds!.includes(req)) return;
        takeOut(data, req);
        resize(onto, () => onto.orRequireds!.push(req));
        return onto;
    }
    takeOut(data, req);
    const { list, group } = placeIn(data.requireds, onto)!;
    const made = make(data.requireds, 'or', { orRequireds: [onto, req] });
    const at = list.indexOf(onto);
    list[at] = made;
    if (group) made.showRequired = false;
    return list[at];
}
/** Out of its group, needed on its own. */
export function putAlone(data: Target, req: Requireds) {
    if (data.requireds.includes(req)) return;
    takeOut(data, req);
    data.requireds.push(Object.assign(req, { showRequired: data.requireds.length ? data.requireds.some((x) => x.showRequired) : isWritten() }));
}

// The words the player reads, as long as the author has not set other defaults.
const STOCK = { before: 'Required:', after: 'choice' };
const BY_OPERATOR: Record<string, string> = { 1: 'More than', 2: STOCK.before, 3: 'Exactly', 4: 'At most', 5: 'Less than', 6: 'Not' };
export const wordsFor = (req: Requireds): Partial<Requireds> => ({
    ...groupWords(req),
    beforeText: app.defaultBeforeReq !== STOCK.before ? app.defaultBeforeReq : req.type === 'id' && !req.required ? 'Incompatible with:' : BY_OPERATOR[req.operator || 2],
    afterText: app.defaultAfterReq === STOCK.after ? '' : app.defaultAfterReq,
});
// ICC writes a group as "1 of A, B", and one that must not hold like any other. Ours is a sentence, written again before saving:
// titles change.
const joined = (texts: string[], last: string) => texts.length < 2 ? texts.join('') : `${texts.slice(0, -1).join(', ')} ${last} ${texts[texts.length - 1]}`;
function sentence(req: Requireds, isInner = false): string {
    if (req.type !== 'or') return (req.type === 'id' && !req.required ? 'not ' : BY_OPERATOR[req.operator ?? ''] && !['2', ''].includes(req.operator ?? '') ? `${BY_OPERATOR[req.operator!].toLowerCase()} ` : '') + getReqText(req).trim();
    const mode = modeOf(req), texts = (req.orRequireds ?? []).map((x) => sentence(x, true));
    if (texts.length === 1 && mode !== 'none') return texts[0];
    const text = mode === 'any' ? joined(texts, 'or') : mode === 'all' ? joined(texts, 'and') : `${modeText(mode).toLowerCase()} ${joined(texts, 'and')}`;
    return isInner ? `(${text})` : text;
}
const isEnglish = () => app.defaultBeforeReq === STOCK.before && app.defaultAfterReq === STOCK.after && app.defaultOrReq === 'of';
function groupWords(req: Requireds): Partial<Requireds> {
    if (req.type !== 'or' || !isEnglish()) return {};
    if (req.editorGroup) {
        const { length } = req.orRequireds ?? [];
        return { customTextIsOn: true, editorText: true, customText: length > 4 ? `Only one of “${groupMap.get(req.editorGroup)?.name}”` : `Incompatible with: ${joined(req.orRequireds!.map((x) => sentence(x, true)), 'and')}` };
    }
    return { customTextIsOn: true, editorText: true, customText: `${STOCK.before} ${sentence(req)}` };
}
export function nameGroups(list?: Requireds[]) {
    if (!list) return app.rows.forEach((row) => row.objects.forEach((choice) => { nameGroups(choice.requireds); choice.addons?.forEach((addon) => nameGroups(addon.requireds)); }));
    for (const req of list) if (req.editorText) Object.assign(req, groupWords(req));
}
/** Shown to the player like the others of the list; the first one as the author has set in Defaults. */
function make(list: Requireds[], type: string, more: Partial<Requireds>) {
    const showRequired = list.length ? list.some((req) => req.showRequired) : isWritten();
    const req = newRequirement(type, { showRequired, ...more });
    return Object.assign(req, wordsFor(req));
}
const naming = (list: Requireds[], id: string, isNeeded: boolean) => list.find((req) => req.type === 'id' && !!req.required === isNeeded && isPlain(req) && idOf(req) === id);
const remove = (list: Requireds[], req: Requireds | undefined) => { if (req) list.splice(list.indexOf(req), 1); };

/** Adds the choice to the requirements, if it is not there yet; `any`: to the first list of which one is enough. */
export function askFor(data: Target, how: 'needs' | 'any' | 'not', id: string) {
    if (how !== 'any') return void (naming(data.requireds, id, how === 'needs') || toggleChoice(data, how, id));
    const list = sortRules(data.requireds).any.find((req) => req.orRequireds!.every((one) => one.type === 'id'));
    if (!list || !naming(list.orRequireds!, id, true)) toggleChoice(data, list ?? 'any', id);
}

/** Where the next click goes. `when`: into the condition of this requirement. */
export type Slot = 'needs' | 'not' | 'any' | Requireds | { when: Requireds };
/** A click on a choice: into the list of the slot, or out of it. `both`: a ban also stands on the other choice.
 *  Returns the slot the next click goes to. */
export function toggleChoice(data: Target, slot: Slot, id: string, both = true): Slot {
    const list = data.requireds;
    if ('id' in data && data.id === id && !isScore(data) && !isRow(data)) return slot;
    if (slot === 'needs' || slot === 'not') {
        const isNeeded = slot === 'needs';
        const old = naming(list, id, isNeeded);
        if (old) remove(list, old);
        else {
            if (naming(list, id, !isNeeded)) toggleChoice(data, isNeeded ? 'not' : 'needs', id, both); // not both at once
            list.push(make(list, 'id', { reqId: id, required: isNeeded }));
        }
        const other = choiceMap.get(id)?.choice;
        if (!isNeeded && both && other && isTakeable(data)) {
            const back = naming(other.requireds, data.id, false);
            if (old) remove(other.requireds, back);
            else if (!back) other.requireds.push(make(other.requireds, 'id', { reqId: data.id, required: false }));
        }
        return slot;
    }
    if (slot === 'any') {
        list.push(make(list, 'or', { orRequireds: [make([], 'id', { reqId: id })] }));
        return list[list.length - 1];
    }
    if ('when' in slot) {
        const when = slot.when.requireds ??= [], old = naming(when, id, true);
        if (old) remove(when, old);
        else when.push(make([], 'id', { reqId: id }));
        return slot;
    }
    const old = naming(slot.orRequireds!, id, true);
    if (!old) resize(slot, () => slot.orRequireds!.push(make([], 'id', { reqId: id })));
    else {
        const isLast = slot.orRequireds!.length === 1;
        takeOut(data, old);
        if (isLast) return 'any';
    }
    return slot;
}
/** Does the ban on `id` stand on both sides? */
export const isMutual = (data: Target, id: string) => isTakeable(data) && !!naming(choiceMap.get(id)?.choice.requireds ?? [], data.id, false);

export function addPoints(data: Target, pointId: string) {
    data.requireds.push(make(data.requireds, 'points', { reqId: pointId, operator: '2', reqPoints: 1, cmpType: NUMBER }));
}
export function addShared(data: Target, id: string) {
    data.requireds.push(make(data.requireds, 'gid', { reqId: id }));
}
export function addCount(data: Target) {
    const row = app.rows.find((row) => row.objects.length && row !== data) ?? app.rows[0];
    data.requireds.push(make(data.requireds, 'selFromRows', { selRows: [row.id], operator: '2', reqPoints: 1, cmpType: NUMBER }));
}
export function setOperator(req: Requireds, operator: string) {
    const isOurs = req.beforeText === wordsFor(req).beforeText;
    req.operator = operator;
    if (isOurs) req.beforeText = wordsFor(req).beforeText!;
}
/** `place`: row:<id>, group:<id> or whole. */
export function countIn(req: Requireds, place: string) {
    const [kind, id] = [place.split(':')[0], place.slice(place.indexOf(':') + 1)];
    req.type = kind === 'row' ? 'selFromRows' : kind === 'group' ? 'selFromGroups' : 'selFromWhole';
    delete req.selRows;
    delete req.selGroups;
    if (kind === 'row') req.selRows = [id];
    if (kind === 'group') req.selGroups = [id];
}
export const placeOf = (req: Requireds) => {
    if (req.type === 'selFromWhole') return 'whole';
    const ids = (req.type === 'selFromRows' ? req.selRows : req.selGroups) ?? [];
    return ids.length === 1 ? `${req.type === 'selFromRows' ? 'row' : 'group'}:${ids[0]}` : 'several';
};
