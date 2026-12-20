import { tick } from 'svelte';
import { app, scoreSet, choiceMap, groupMap, objectDesignMap } from '$core/store/state/app.svelte';
import { generateId } from '$core/store/text/labels';
import { deleteDiscount } from '$core/store/engine/discount';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { type Row, type Choice, type SelectableAddon, type Addon } from '$core/store/types';
import { menuVariables } from './state.svelte';
import { exportData } from './import-export';
import { removeAnchor } from './ui-misc';

export function pasteObject(row: Row, num: number) {
    if (typeof app.tmpChoice === 'undefined' || app.tmpChoice.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        const id = generateId(0, app.objectIdLength, 'choice');
        const clone: Choice = JSON.parse(JSON.stringify(app.tmpChoice[0]));
        const index = num === -1 ? row.objects.length : num + 1;
        
        clone.id = id;
        clone.index = index;
        clone.isActive = false;
        delete clone.forcedActivated;

        for (let i = 0; i < clone.scores.length; i++) {
            const score = clone.scores[i];

            score.idx = generateId(0, 5, 's');
            scoreSet.add(score.idx);
            if (clone.isSelectableMultiple) {
                delete score.isActiveMul;
                delete score.isActiveMulMinus;
            } else {
                delete score.isActive;
            }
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

        if (num === -1) {
            row.objects.push(clone);
        } else {
            row.objects.splice(num, 0, clone);
        }
        choiceMap.set(id, {choice: row.objects[index], row: row});
        if (clone.addons) {
            for (let i = 0; i < clone.addons.length; i++) {
                const addon = clone.addons[i];

                addon.parentId = clone.id;
                if (addon.isSelectable) {
                    addon.isActive = false;
                    delete addon.forcedActivated;
                    delete addon.appliedDisChoices;
                    addon.id = generateId(0, 4, 'addon');

                    if (addon.scores) {
                        for (let j = 0; j < addon.scores.length; j++) {
                            const score = addon.scores[j];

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
                    choiceMap.set(addon.id, {choice: row.objects[index].addons[i] as SelectableAddon, row: row});
                }
            }
        }

        if (clone.groups) {
            for (let i = 0; i < clone.groups.length; i++) {
                let group = groupMap.get(clone.groups[i]);
                if (typeof group !== 'undefined') {
                    let elementIndex = group.elements.indexOf(id);
                    if (elementIndex === -1) group.elements.push(id);
                }
            }
        }
        if (clone.objectDesignGroups) {
            for (let i = 0; i < clone.objectDesignGroups.length; i++) {
                let dGroup = objectDesignMap.get(clone.objectDesignGroups[i]);
                if (typeof dGroup !== 'undefined') {
                    let elementIndex = dGroup.elements.indexOf(id);
                    if (elementIndex === -1) dGroup.elements.push(id);
                }
            }
        }

        if (num !== -1) {
            for (let i = num; i < row.objects.length; i++) {
                row.objects[i].index = i;
            }
        }
    }
}
export function clearClipboard(type: number) {
    switch (type) {
        case 0:
            app.tmpRow = [];
            snackbarVariables.labelText = 'Row clipboard cleared.';
            break;
        case 1:
            app.tmpChoice = [];
            snackbarVariables.labelText = 'Choice clipboard cleared.';
            break;
        case 2:
            app.tmpRequired = [];
            snackbarVariables.labelText = 'Requirement clipboard cleared.';
            break;
        case 3:
            app.tmpScore = [];
            snackbarVariables.labelText = 'Score clipboard cleared.';
            break;
        case 4:
            app.tmpAddon = [];
            snackbarVariables.labelText = 'Addon clipboard cleared.';
            break;
        case 5:
            app.tmpGroup = [];
            snackbarVariables.labelText = 'Group clipboard cleared.';
            break;
        case 6:
            app.tmpDesignGroup = [];
            snackbarVariables.labelText = 'Design Group clipboard cleared.';
            break;
    }
    snackbarVariables.isOpen = true;
}
function copyObject(localChoice: Choice) {
    if (typeof app.tmpChoice === 'undefined') app.tmpChoice = [];
    const tmpChoice = JSON.parse(JSON.stringify(localChoice));

    tmpChoice.isActive = false;
    delete tmpChoice.forcedActivated;
    delete tmpChoice.appliedDisChoices;
    if (typeof tmpChoice.scores !== 'undefined' && tmpChoice.scores.length > 0) {
        for (let i = 0; i < tmpChoice.scores.length; i++) {
            const tmpScore = tmpChoice.scores[i];
            deleteDiscount(tmpScore);
        }
    }
    app.tmpChoice.length = 0;
    app.tmpChoice.push(tmpChoice);
    snackbarVariables.labelText = 'Copied to clipboard.';
    snackbarVariables.isOpen = true;
}
function copyScores(data: Choice | SelectableAddon) {
    if (data.scores && data.scores.length > 0) {
        if (typeof app.tmpScore === 'undefined') app.tmpScore = [];
        app.tmpScore.length = 0;
        for (let i = 0; i < data.scores.length; i++) {
            const score = JSON.parse(JSON.stringify(data.scores[i]));
            deleteDiscount(score);
            app.tmpScore.push(score);
        }
        snackbarVariables.labelText = 'Copied to clipboard.';
        snackbarVariables.isOpen = true;
    } else {
        snackbarVariables.labelText = 'Nothing to copy.';
        snackbarVariables.isOpen = true;
    }
}
function pasteScore(data: Choice | SelectableAddon) {
    if (typeof app.tmpScore === 'undefined' || app.tmpScore.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        for (var i = 0; i < app.tmpScore.length; i++) {
            const tmpScore = JSON.parse(JSON.stringify(app.tmpScore[i]));
            deleteDiscount(tmpScore);
            tmpScore.idx = generateId(0, 5, 's');
            if (typeof data.scores === 'undefined') data.scores = [];
            data.scores.push(tmpScore);
        }
    }
}
function copyAddons(localChoice: Choice) {
    if (localChoice.addons && localChoice.addons.length > 0) {
        if (typeof app.tmpAddon === 'undefined') app.tmpAddon = [];
        app.tmpAddon.length = 0;
        for (let i = 0; i < localChoice.addons.length; i++) {
            const addon = JSON.parse(JSON.stringify(localChoice.addons[i]));
            app.tmpAddon.push(addon);
        }
        snackbarVariables.labelText = 'Copied to clipboard.';
        snackbarVariables.isOpen = true;
    } else {
        snackbarVariables.labelText = 'Nothing to copy.';
        snackbarVariables.isOpen = true;
    }
}
function pasteAddon(localRow: Row, localChoice: Choice) {
    if (typeof app.tmpAddon === 'undefined' || app.tmpAddon.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        for (var i = 0; i < app.tmpAddon.length; i++) {
            const tmpAddon = JSON.parse(JSON.stringify(app.tmpAddon[i]));
            tmpAddon.parentId = localChoice.id;
            if (tmpAddon.isSelectable) {
                tmpAddon.isActive = false;
                delete tmpAddon.forcedActivated;
                delete tmpAddon.appliedDisChoices;
                tmpAddon.id = generateId(0, app.objectIdLength, 'addon');

                if (tmpAddon.scores) {
                    for (let j = 0; j < tmpAddon.scores.length; j++) {
                        const score = tmpAddon.scores[j];

                        score.idx = generateId(0, 5, 's');
                        scoreSet.add(score.idx);
                        if (tmpAddon.isSelectableMultiple) {
                            delete score.isActiveMul;
                            delete score.isActiveMulMinus;
                        } else {
                            delete score.isActive;
                        }
                        delete score.setValue;
                        deleteDiscount(score);
                    }
                }
            }
            if (typeof localChoice.addons === 'undefined') localChoice.addons = [];
            localChoice.addons.push(tmpAddon);
            if (tmpAddon.isSelectable) {
                const idx = localChoice.addons.length - 1;
                const addon = localChoice.addons[idx];

                choiceMap.set(addon.id, {choice: localChoice.addons[idx] as SelectableAddon, row: localRow});
            }
        }
    }
}
function copyRequireds(data: Choice | Addon) {
    if (data.requireds && data.requireds.length > 0) {
        if (typeof app.tmpRequired === 'undefined') app.tmpRequired = [];
        app.tmpRequired.length = 0;
        for (let i = 0; i < data.requireds.length; i++) {
            const required = JSON.parse(JSON.stringify(data.requireds[i]));
            app.tmpRequired.push(required);
        }
        snackbarVariables.labelText = 'Copied to clipboard.';
        snackbarVariables.isOpen = true;
    } else {
        snackbarVariables.labelText = 'Nothing to copy.';
        snackbarVariables.isOpen = true;
    }
}
function pasteRequired(data: Choice | Addon) {
    if (typeof app.tmpRequired === 'undefined' || app.tmpRequired.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        for (var i = 0; i < app.tmpRequired.length; i++) {
            const tmpRequired = JSON.parse(JSON.stringify(app.tmpRequired[i]));
            if (typeof data.requireds === 'undefined') data.requireds = [];
            data.requireds.push(tmpRequired);
        }
    }
}
function copyGroups(data: Choice | SelectableAddon) {
    if (data.groups && data.groups.length > 0) {
        if (typeof app.tmpGroup === 'undefined') app.tmpGroup = [];
        app.tmpGroup.length = 0;
        for (let i = 0; i < data.groups.length; i++) {
            app.tmpGroup.push(data.groups[i]);
        }
        snackbarVariables.labelText = 'Copied to clipboard.';
        snackbarVariables.isOpen = true;
    } else {
        snackbarVariables.labelText = 'Nothing to copy.';
        snackbarVariables.isOpen = true;
    }
}
function pasteGroup(data: Choice | SelectableAddon) {
    if (typeof app.tmpGroup === 'undefined' || app.tmpGroup.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        for (var i = 0; i < app.tmpGroup.length; i++) {
            const group = groupMap.get(app.tmpGroup[i]);
            if (typeof group !== 'undefined') {
                if (typeof data.groups === 'undefined') data.groups = [];
                data.groups.push(app.tmpGroup[i]);

                const elementIndex = group.elements.indexOf(data.id);
                if (elementIndex === -1) group.elements.push(data.id);
            }
        }
    }
}
function copyDesignGroups(localChoice: Choice) {
    if (localChoice.objectDesignGroups && localChoice.objectDesignGroups.length > 0) {
        if (typeof app.tmpDesignGroup === 'undefined') app.tmpDesignGroup = [];
        app.tmpDesignGroup.length = 0;
        for (let i = 0; i < localChoice.objectDesignGroups.length; i++) {
            app.tmpDesignGroup.push(localChoice.objectDesignGroups[i]);
        }
        snackbarVariables.labelText = 'Copied to clipboard.';
        snackbarVariables.isOpen = true;
    } else {
        snackbarVariables.labelText = 'Nothing to copy.';
        snackbarVariables.isOpen = true;
    }
}
function pasteDesignGroup(localChoice: Choice) {
    if (typeof app.tmpDesignGroup === 'undefined' || app.tmpDesignGroup.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        for (var i = 0; i < app.tmpDesignGroup.length; i++) {
            const dGroup = objectDesignMap.get(app.tmpDesignGroup[i]);
            if (typeof dGroup !== 'undefined') {
                if (typeof localChoice.objectDesignGroups === 'undefined') localChoice.objectDesignGroups = [];
                localChoice.objectDesignGroups.push(app.tmpDesignGroup[i]);

                const elementIndex = dGroup.elements.indexOf(localChoice.id);
                if (elementIndex === -1) dGroup.elements.push(localChoice.id);
            }
        }
    }
}
export function choiceContext(e: MouseEvent, localRow: Row, localChoice: Choice) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyObject(localChoice);
    menuVariables.paste = () => pasteObject(localRow, localChoice.index);
    menuVariables.clear = () => clearClipboard(1);
    menuVariables.export = () => exportData(localChoice, 'choice');
    menuVariables.parent = localRow;
    menuVariables.importType = 'choice';
    menuVariables.importNum = localChoice.index + 1;
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}
export function requiredContext(e: MouseEvent, data: Choice | Addon) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyRequireds(data);
    menuVariables.paste = () => pasteRequired(data);
    menuVariables.clear = () => clearClipboard(2);
    menuVariables.export = () => exportData(data.requireds, 'req');
    menuVariables.parent = data;
    menuVariables.importType = 'req';
    menuVariables.importNum = data.requireds.length;
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}
export function scoreContext(e: MouseEvent, data : Choice | SelectableAddon) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyScores(data);
    menuVariables.paste = () => pasteScore(data);
    menuVariables.clear = () => clearClipboard(3);
    menuVariables.export = () => exportData(data.scores, 'score');
    menuVariables.parent = data;
    menuVariables.importType = 'score';
    menuVariables.importNum = data.scores.length;
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}
export function addonContext(e: MouseEvent, localRow: Row, localChoice: Choice) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyAddons(localChoice);
    menuVariables.paste = () => pasteAddon(localRow, localChoice);
    menuVariables.clear = () => clearClipboard(4);
    menuVariables.export = () => exportData(localChoice.addons, 'addon');
    menuVariables.parent = localChoice;
    menuVariables.importType = 'addon';
    menuVariables.importNum = localChoice.addons.length;
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}
export function groupContext(e: MouseEvent, data: Choice | SelectableAddon) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyGroups(data);
    menuVariables.paste = () => pasteGroup(data);
    menuVariables.clear = () => clearClipboard(5);
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}
export function dGroupContext(e: MouseEvent, localChoice: Choice) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyDesignGroups(localChoice);
    menuVariables.paste = () => pasteDesignGroup(localChoice);
    menuVariables.clear = () => clearClipboard(6);
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}
