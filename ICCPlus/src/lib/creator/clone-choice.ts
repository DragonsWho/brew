// Shared steps for cloning a choice into a row (editor copy/clone actions).
import { app, scoreSet, groupMap, objectDesignMap } from '$core/store/state/app.svelte';
import { generateId } from '$core/store/text/labels';
import { deleteDiscount } from '$core/store/engine/discount';
import type { Addon, Choice } from '$core/store/types';

// Inactive, fresh score ids; backpack-button requirement re-counted (id and index are set by the caller).
export function resetClonedChoiceState(clone: Choice) {
    clone.isActive = false;
    delete clone.forcedActivated;
    delete clone.appliedDisChoices;

    for (let j = 0; j < clone.scores.length; j++) {
        const score = clone.scores[j];

        score.idx = generateId(0, 5, 's');
        scoreSet.add(score.idx);
        delete score.isActive;
        delete score.setValue;
        deleteDiscount(score);
    }

    if (clone.backpackBtnRequirement) {
        if (typeof app.hideBackpackBtn !== 'undefined') {
            app.hideBackpackBtn += 1;
        } else {
            delete clone.backpackBtnRequirement;
        }
    }
}

// Register the clone in its groups and object design groups.
export function addCloneToGroups(clone: Choice) {
    if (clone.groups) {
        for (let j = 0; j < clone.groups.length; j++) {
            let group = groupMap.get(clone.groups[j]);
            if (typeof group !== 'undefined') {
                let elementIndex = group.elements.indexOf(clone.id);
                if (elementIndex === -1) group.elements.push(clone.id);
            }
        }
    }
    if (clone.objectDesignGroups) {
        for (let j = 0; j < clone.objectDesignGroups.length; j++) {
            let dGroup = objectDesignMap.get(clone.objectDesignGroups[j]);
            if (typeof dGroup !== 'undefined') {
                let elementIndex = dGroup.elements.indexOf(clone.id);
                if (elementIndex === -1) dGroup.elements.push(clone.id);
            }
        }
    }
}

// Re-parent an addon of a cloned choice; selectable addons get a new id and reset state.
// Returns true when the caller should register the addon in choiceMap.
export function resetClonedAddon(addon: Addon, parentId: string): boolean {
    addon.parentId = parentId;
    if (!addon.isSelectable) return false;

    addon.isActive = false;
    delete addon.forcedActivated;
    delete addon.appliedDisChoices;
    addon.id = generateId(0, app.objectIdLength, 'addon');

    if (addon.scores) {
        for (let k = 0; k < addon.scores.length; k++) {
            const score = addon.scores[k];

            score.idx = generateId(0, 5, 's');
            scoreSet.add(score.idx);
            if (addon.isSelectableMultiple) {
                delete score.isActiveMul;
                delete score.isActiveMulMinus;
            } else {
                delete score.isActive;
            }
            delete score.setValue;
            deleteDiscount(score);
        }
    }
    return true;
}
