import { type Choice, type SelectableAddon, type Row, type Requireds } from '../types';
import { rowMap, app, scoreSet, choiceMap, groupMap, objectDesignMap } from '../state/app.svelte';
import { generateId } from '../text/labels';
import { deleteDiscount } from '../engine/discount';

/** `id/D#1/ON#2` → `id/D#3/ON#2`: the same choice in copy number 3. */
function inCopy(id: string, suffix: string) {
    const [base, ...count] = id.split('/ON#');
    return `${base.split('/D#')[0]}${suffix}${count.length > 0 ? `/ON#${count[0]}` : ''}`;
}

/** Points the requirements at the copies. Nested ones (`req.requireds`) keep the originals, see known-issues #19. */
function requireCopies(reqs: Requireds[] | undefined, suffix: string) {
    for (const req of reqs ?? []) {
        if (req.type === 'id') {
            req.reqId = inCopy(req.reqId, suffix);
        } else if (req.type === 'or') {
            for (const orReq of req.orRequired) {
                if (typeof orReq.req !== 'undefined') orReq.req = inCopy(orReq.req, suffix);
            }
        }
    }
}

// The trailing comma is part of the saved format.
const listInCopy = (list: string, suffix: string) => list.split(',').map((id) => `${inCopy(id, suffix)},`).join('');

/** The "duplicate row" function: a fresh copy of row `duplicateRowId` after row `duplicateRowPlace`, ids end in `/D#n`. */
export function duplicateRow(localChoice: Choice | SelectableAddon) {
    const { duplicateRowId: sourceId, duplicateRowPlace: placeId } = localChoice;
    if (typeof sourceId === 'undefined' || typeof placeId === 'undefined') return;

    const source = rowMap.get(sourceId);
    const place = rowMap.get(placeId);
    if (typeof source === 'undefined' || typeof place === 'undefined') return;

    const baseId = sourceId.split('/D#')[0];
    const suffix = `/D#${[...rowMap.keys()].filter((id) => id.split('/D#')[0] === baseId).length}`;
    const newRow: Row = JSON.parse(JSON.stringify(source));

    newRow.id = inCopy(newRow.id, suffix);

    for (const choice of newRow.objects) {
        choice.id = inCopy(choice.id, suffix);
        choice.isActive = false;
        delete choice.forcedActivated;
        delete choice.appliedDisChoices;

        for (const score of choice.scores) {
            score.idx = generateId(0, 5, 's');
            scoreSet.add(score.idx);
            if (choice.isSelectableMultiple) {
                delete score.isActiveMul;
                delete score.isActiveMulMinus;
            } else {
                delete score.isActive;
            }
            delete score.setValue;
            delete score.paid;
            deleteDiscount(score);
        }

        for (const addon of choice.addons) addon.parentId = choice.id;

        if (!localChoice.dRowAddSufReq) {
            requireCopies(choice.requireds, suffix);
            for (const score of choice.scores) requireCopies(score.requireds, suffix);
            for (const addon of choice.addons) requireCopies(addon.requireds, suffix);
        }

        if (!localChoice.dRowAddSufFunc) {
            if (choice.activateOtherChoice && typeof choice.activateThisChoice !== 'undefined') {
                choice.activateThisChoice = listInCopy(choice.activateThisChoice, suffix);
            }
            if (choice.deactivateOtherChoice && typeof choice.deactivateThisChoice !== 'undefined') {
                choice.deactivateThisChoice = listInCopy(choice.deactivateThisChoice, suffix);
            }
            if (choice.duplicateRow && typeof choice.duplicateRowId !== 'undefined' && typeof choice.duplicateRowPlace !== 'undefined') {
                choice.duplicateRowId = inCopy(choice.duplicateRowId, suffix);
                choice.duplicateRowPlace = inCopy(choice.duplicateRowPlace, suffix);
            }
        }

        if (choice.backpackBtnRequirement) {
            if (typeof app.hideBackpackBtn !== 'undefined') {
                app.hideBackpackBtn += 1;
            } else {
                delete choice.backpackBtnRequirement;
            }
        }
    }

    const rows = place.isBackpack ? app.backpack : app.rows;
    const at = place.index + 1;
    rows.splice(at, 0, newRow);
    for (let i = at; i < rows.length; i++) rows[i].index = i;

    const row = rows[at];
    rowMap.set(row.id, row);
    for (const choice of row.objects) choiceMap.set(choice.id, { choice, row });
    joinGroups(row);
}
/** The cards of a copied row are in the groups of the original ones. */
export function joinGroups(row: Row) {
    for (const choice of row.objects) {
        const lists = [...(choice.groups ?? []).map((id) => groupMap.get(id)), ...(choice.objectDesignGroups ?? []).map((id) => objectDesignMap.get(id))];
        for (const list of lists) {
            if (list && !list.elements.includes(choice.id)) list.elements.push(choice.id);
        }
    }
}
