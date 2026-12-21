import { app, scoreSet, groupMap, objectDesignMap, rowDesignMap } from '$core/store/state/app.svelte';
import { generateId } from '$core/store/text/labels';
import { deleteDiscount } from '$core/store/engine/discount';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import type { Row, Choice, Score, ChoiceFunc } from '$core/store/types';

// Shared steps of the editor store for registering pasted, cloned or imported objects (moved verbatim).

// Opens the snackbar with the given text.
export function showSnack(text: string) {
    snackbarVariables.labelText = text;
    snackbarVariables.isOpen = true;
}

// Gives each score a fresh idx, registers it in scoreSet and drops its runtime state.
export function resetScores(scores: Score[], multiple: boolean | undefined) {
    for (let i = 0; i < scores.length; i++) {
        const score = scores[i];

        score.idx = generateId(0, 5, 's');
        scoreSet.add(score.idx);
        if (multiple) {
            delete score.isActiveMul;
            delete score.isActiveMulMinus;
        } else {
            delete score.isActive;
        }
        delete score.setValue;
        deleteDiscount(score);
    }
}

// Counts a backpack-button requirement, or drops it when the project has no backpack button.
export function countBackpackReq(obj: ChoiceFunc) {
    if (obj.backpackBtnRequirement) {
        if (typeof app.hideBackpackBtn !== 'undefined') {
            app.hideBackpackBtn += 1;
        } else {
            delete obj.backpackBtnRequirement;
        }
    }
}

// Adds the choice id to its groups and object design groups.
export function linkChoiceGroups(choice: Choice) {
    if (choice.groups) {
        for (let j = 0; j < choice.groups.length; j++) {
            const group = groupMap.get(choice.groups[j]);
            if (typeof group !== 'undefined') {
                const elementIndex = group.elements.indexOf(choice.id);
                if (elementIndex === -1) group.elements.push(choice.id);
            }
        }
    }
    if (choice.objectDesignGroups) {
        for (let j = 0; j < choice.objectDesignGroups.length; j++) {
            const dGroup = objectDesignMap.get(choice.objectDesignGroups[j]);
            if (typeof dGroup !== 'undefined') {
                const elementIndex = dGroup.elements.indexOf(choice.id);
                if (elementIndex === -1) dGroup.elements.push(choice.id);
            }
        }
    }
}

// Adds the row id to its groups and row design groups.
export function linkRowGroups(row: Row) {
    if (row.groups) {
        for (let i = 0; i < row.groups.length; i++) {
            const group = groupMap.get(row.groups[i]);
            if (typeof group !== 'undefined') {
                const elementIndex = group.rowElements.indexOf(row.id);
                if (elementIndex === -1) group.rowElements.push(row.id);
            }
        }
    }
    if (row.rowDesignGroups) {
        for (let i = 0; i < row.rowDesignGroups.length; i++) {
            const dGroup = rowDesignMap.get(row.rowDesignGroups[i]);
            if (typeof dGroup !== 'undefined') {
                const elementIndex = dGroup.elements.indexOf(row.id);
                if (elementIndex === -1) dGroup.elements.push(row.id);
            }
        }
    }
}
