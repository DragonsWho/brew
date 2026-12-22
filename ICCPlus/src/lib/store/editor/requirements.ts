// Requirements as the author thinks of them: needs these, any of these, not with those, so many points, so many taken.
// 95 % of the rows, choices and prices with requirements in real games are nothing but these (146 games, 36 380 lists).
// Everything else keeps its own form (EditRequired.svelte) and is shown as a sentence.

import { app, choiceMap } from '$core/store/state/app.svelte';
import { NUMBER } from '$core/store/constants';
import type { Addon, Choice, Requireds, Row, Score } from '$core/store/types';

export type Target = Row | Choice | Addon | Score;
export const isScore = (data: object): data is Score => 'idx' in data && 'value' in data;
export const isRow = (data: object): data is Row => 'objects' in data;
/** A choice or an addon that can be selected: others can name it. */
export const isTakeable = (data: Target): data is Choice => !isRow(data) && !isScore(data) && (!('parentId' in data) || !!(data as Addon).isSelectable);

export function newRequirement(type: string, more: Partial<Requireds> = {}): Requireds {
    return {
        required: true, requireds: [], orRequired: type === 'word' ? [{ req: '' }] : [], orRequireds: [], id: '', type,
        reqId: '', reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: app.defaultUseShowReq, operator: '',
        afterText: app.defaultAfterReq, beforeText: app.defaultBeforeReq, orNum: 1, selNum: 1, selFromOperators: '1',
        cmpType: undefined, more: [], ...more,
    };
}

const isPlain = (req: Requireds) => !req.requireds?.length && !req.more?.length;
const isNumber = (req: Requireds) => isPlain(req) && req.required && !req.cmpType;
const COUNTS = ['selFromRows', 'selFromGroups', 'selFromWhole'];
export const idOf = (req: Requireds) => req.reqId.split('/ON#')[0];

export type Rules = Record<'needs' | 'not' | 'any' | 'points' | 'counts' | 'other', Requireds[]>;
export function sortRules(list: Requireds[]): Rules {
    const rules: Rules = { needs: [], not: [], any: [], points: [], counts: [], other: [] };
    for (const req of list) {
        const kind = req.type === 'id' && isPlain(req) ? req.required ? 'needs' : 'not'
            : req.type === 'or' && isPlain(req) && req.required && req.orRequireds?.every((x) => x.type === 'id' && x.required && isPlain(x)) ? 'any'
            : req.type === 'points' && isNumber(req) ? 'points'
            : COUNTS.includes(req.type) && isNumber(req) ? 'counts' : 'other';
        rules[kind].push(req);
    }
    return rules;
}

// The words the player reads, as long as the author has not set other defaults.
const STOCK = { before: 'Required:', after: 'choice' };
const BY_OPERATOR: Record<string, string> = { 1: 'More than', 2: STOCK.before, 3: 'Exactly', 4: 'At most', 5: 'Less than', 6: 'Not' };
export const wordsFor = (req: Requireds) => ({
    beforeText: app.defaultBeforeReq !== STOCK.before ? app.defaultBeforeReq : req.type === 'id' && !req.required ? 'Incompatible with:' : BY_OPERATOR[req.operator || 2],
    afterText: app.defaultAfterReq === STOCK.after ? '' : app.defaultAfterReq,
});
/** Shown to the player like the others of the list; the first one as the author has set in Defaults. */
function make(list: Requireds[], type: string, more: Partial<Requireds>) {
    const showRequired = list.length ? list.some((req) => req.showRequired) : app.defaultUseShowReq;
    const req = newRequirement(type, { showRequired, ...more });
    return Object.assign(req, wordsFor(req));
}
const naming = (list: Requireds[], id: string, isNeeded: boolean) => list.find((req) => req.type === 'id' && !!req.required === isNeeded && isPlain(req) && idOf(req) === id);
const remove = (list: Requireds[], req: Requireds | undefined) => { if (req) list.splice(list.indexOf(req), 1); };

export type Slot = 'needs' | 'not' | Requireds | 'any';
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
    const old = naming(slot.orRequireds!, id, true);
    if (!old) slot.orRequireds!.push(make([], 'id', { reqId: id }));
    else if (slot.orRequireds!.length > 1) {
        remove(slot.orRequireds!, old);
        slot.orNum = Math.min(slot.orNum ?? 1, slot.orRequireds!.length);
    } else {
        remove(list, slot);
        return 'any';
    }
    return slot;
}
/** Does the ban on `id` stand on both sides? */
export const isMutual = (data: Target, id: string) => isTakeable(data) && !!naming(choiceMap.get(id)?.choice.requireds ?? [], data.id, false);

export function addPoints(data: Target, pointId: string) {
    data.requireds.push(make(data.requireds, 'points', { reqId: pointId, operator: '2', reqPoints: 1, cmpType: NUMBER }));
}
export function addCount(data: Target) {
    const row = app.rows.find((row) => row.objects.length && row !== data) ?? app.rows[0];
    data.requireds.push(make(data.requireds, 'selFromRows', { selRows: [row.id], operator: '2', reqPoints: 1, cmpType: NUMBER }));
}
export function setOperator(req: Requireds, operator: string) {
    const isOurs = req.beforeText === wordsFor(req).beforeText;
    req.operator = operator;
    if (isOurs) req.beforeText = wordsFor(req).beforeText;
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
