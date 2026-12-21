import { app, rowMap, choiceMap, activatedMap, tmpActivatedMap, scoreSet, groupMap, objectDesignMap, rowDesignMap } from '$core/store/state/app.svelte';
import { generateId } from '$core/store/text/labels';
import { dlgVariables, snackbarVariables } from '$core/store/state/ui.svelte';
import { deleteDiscount } from '$core/store/engine/discount';
import { menuVariables } from '$lib/store/editor/state.svelte';
import { removeAnchor } from '$lib/store/editor/ui-misc';
import { clearClipboard } from '$lib/store/editor/clipboard';
import { exportData } from '$lib/store/editor/import-export';
import type { Row, SelectableAddon } from '$core/store/types';
import { tick } from 'svelte';

// Row operations of the creator, moved verbatim from CreatorMain.svelte (they use no component state).

export function rowContext(e: MouseEvent, row: Row, num: number) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    if (menuVariables.isOpen) {
        menuVariables.isOpen = false;
        removeAnchor();
    }
    menuVariables.anchor = target.parentElement;
    menuVariables.copy = () => copyRow(row);
    menuVariables.paste = () => pasteRow(num);
    menuVariables.clear = () => clearClipboard(0);
    menuVariables.export = () => exportData(row, 'row');
    menuVariables.importType = 'row';
    menuVariables.importNum = num + 1;
    tick().then(() => {
        menuVariables.isOpen = true;
    });
}

export function cloneRow(row: Row, num: number) {
    let id = generateId(0, app.rowIdLength, 'row');
    let clone: Row = JSON.parse(JSON.stringify(row));

    clone.id = id;
    clone.index = num + 1;
    app.rows.splice(num + 1, 0, clone);
    rowMap.set(id, app.rows[num + 1]);

    for (let i = 0; i < app.rows[num + 1].objects.length; i++) {
        const cChoice = app.rows[num + 1].objects[i];

        cChoice.id = generateId(0, app.objectIdLength, 'choice');
        cChoice.index = i;
        cChoice.isActive = false;
        delete cChoice.forcedActivated;
        delete cChoice.appliedDisChoices;

        for (let j = 0; j < cChoice.scores.length; j++) {
            const score = cChoice.scores[j];

            score.idx = generateId(0, 5, 's');
            scoreSet.add(score.idx);
            delete score.isActive;
            delete score.setValue;
            deleteDiscount(score);
        }

        if (cChoice.backpackBtnRequirement) {
            if (typeof app.hideBackpackBtn !== 'undefined') {
                app.hideBackpackBtn += 1;
            } else {
                delete cChoice.backpackBtnRequirement;
            }
        }

        if (cChoice.groups) {
            for (let j = 0; j < cChoice.groups.length; j++) {
                let group = groupMap.get(cChoice.groups[j]);
                if (typeof group !== 'undefined') {
                    let elementIndex = group.elements.indexOf(cChoice.id);
                    if (elementIndex === -1) group.elements.push(cChoice.id);
                }
            }
        }

        if (cChoice.objectDesignGroups) {
            for (let j = 0; j < cChoice.objectDesignGroups.length; j++) {
                let dGroup = objectDesignMap.get(cChoice.objectDesignGroups[j]);
                if (typeof dGroup !== 'undefined') {
                    let elementIndex = dGroup.elements.indexOf(cChoice.id);
                    if (elementIndex === -1) dGroup.elements.push(cChoice.id);
                }
            }
        }

        choiceMap.set(cChoice.id, {choice: app.rows[num + 1].objects[i], row: app.rows[num + 1]});
        if (cChoice.addons) {
            for (let j = 0; j < cChoice.addons.length; j++) {
                const addon = cChoice.addons[j];

                addon.parentId = cChoice.id;
                if (addon.isSelectable) {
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
                    choiceMap.set(addon.id, {choice: app.rows[num + 1].objects[i].addons[j] as SelectableAddon, row: app.rows[num + 1]});
                }
            }
        }
    }

    if (clone.groups) {
        for (let i = 0; i < clone.groups.length; i++) {
            let group = groupMap.get(clone.groups[i]);
            if (typeof group !== 'undefined') {
                let elementIndex = group.rowElements.indexOf(clone.id);
                if (elementIndex === -1) group.rowElements.push(clone.id);
            }
        }
    }

    if (clone.rowDesignGroups) {
        for (let i = 0; i < clone.rowDesignGroups.length; i++) {
            let dGroup = rowDesignMap.get(clone.rowDesignGroups[i]);
            if (typeof dGroup !== 'undefined') {
                let elementIndex = dGroup.elements.indexOf(clone.id);
                if (elementIndex === -1) dGroup.elements.push(clone.id);
            }
        }
    }

    for (let i = num + 1; i < app.rows.length; i++) {
        app.rows[i].index = i;
    }
}

export function createNewRow(index: number) {
    let id = generateId(0, app.rowIdLength, 'row');
    let idx = app.rows.length;
    if (index === -1) {
        app.rows.push({
            index: idx,
            id: id,
            title: app.defaultRowTitle,
            titleText: app.defaultRowText,
            debugTitle: '',
            objectWidth: app.defaultRowWidth,
            image: '',
            template: app.defaultRowTemplate,
            isButtonRow: false,
            isResultRow: false,
            resultGroupId: '',
            isInfoRow: false,
            defaultAspectWidth: 1,
            defaultAspectHeight: 1,
            allowedChoices: app.defaultRowAllowedChoices,
            currentChoices: 0,
            rowJustify: app.defaultRowJustify,
            requireds: [],
            isEditModeOn: false,
            isRequirementOpen: false,
            objects: [],
            rowDesignGroups: []
        });
        rowMap.set(id, app.rows[idx]);
    } else {
        app.rows.splice(index, 0, {
            index: index,
            id: id,
            title: app.defaultRowTitle,
            titleText: app.defaultRowText,
            debugTitle: '',
            objectWidth: app.defaultRowWidth,
            image: '',
            template: app.defaultRowTemplate,
            isButtonRow: false,
            buttonType: true,
            buttonId: '',
            buttonText: 'Click',
            buttonRandom: false,
            buttonRandomNumber: 1,
            isResultRow: false,
            resultGroupId: '',
            isInfoRow: false,
            defaultAspectWidth: 1,
            defaultAspectHeight: 1,
            allowedChoices: app.defaultRowAllowedChoices,
            currentChoices: 0,
            rowJustify: app.defaultRowJustify,
            requireds: [],
            isEditModeOn: false,
            isRequirementOpen: false,
            objects: [],
            rowDesignGroups: []
        });
        for (let i = index + 1; i < app.rows.length; i++) {
            app.rows[i].index = i;
        }
        rowMap.set(id, app.rows[index]);
    }
}

export function copyRow(row: Row) {
    if (typeof app.tmpRow === 'undefined') app.tmpRow = [];
    app.tmpRow.length = 0;
    app.tmpRow.push(JSON.parse(JSON.stringify(row)));
    snackbarVariables.labelText = 'Copied to clipboard.';
    snackbarVariables.isOpen = true;
}

export function pasteAction(e: MouseEvent, num: number) {
    e.preventDefault();
    pasteRow(num);
    (e.currentTarget as HTMLElement)?.blur();
}

export function pasteRow(num: number) {
    if (typeof app.tmpRow === 'undefined' || app.tmpRow.length === 0) {
        snackbarVariables.labelText = 'The clipboard is empty.';
        snackbarVariables.isOpen = true;
    } else {
        let id = generateId(0, app.rowIdLength, 'row');
        let clone: Row = JSON.parse(JSON.stringify(app.tmpRow[0]));
        let index = app.rows.length;

        clone.id = id;
        if (num === -1) {
            app.rows.push(clone);
        } else {
            app.rows.splice(num + 1, 0, clone);
            index = num + 1;
        }
        rowMap.set(id, app.rows[index]);

        for (let i = 0; i < app.rows[index].objects.length; i++) {
            const cChoice = app.rows[index].objects[i];

            cChoice.id = generateId(0, app.objectIdLength, 'choice');
            cChoice.index = i;
            cChoice.isActive = false;
            delete cChoice.forcedActivated;
            delete cChoice.appliedDisChoices;

            for (let j = 0; j < cChoice.scores.length; j++) {
                const score = cChoice.scores[j];

                score.idx = generateId(0, 5, 's');
                scoreSet.add(score.idx);
                delete score.isActive;
                delete score.setValue;
                deleteDiscount(score);
            }

            for (let j = 0; j < cChoice.addons.length; j++) {
                const addon = cChoice.addons[j];

                addon.parentId = cChoice.id;
                if (addon.isSelectable) {
                    addon.id = generateId(0, app.objectIdLength, 'addon');
                    addon.isActive = false;
                    delete addon.forcedActivated;
                    delete addon.appliedDisChoices;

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
                }
            }

            if (cChoice.backpackBtnRequirement) {
                if (typeof app.hideBackpackBtn !== 'undefined') {
                    app.hideBackpackBtn += 1;
                } else {
                    delete cChoice.backpackBtnRequirement;
                }
            }

            if (cChoice.groups) {
                for (let j = 0; j < cChoice.groups.length; j++) {
                    let group = groupMap.get(cChoice.groups[j]);
                    if (typeof group !== 'undefined') {
                        let elementIndex = group.elements.indexOf(cChoice.id);
                        if (elementIndex === -1) group.elements.push(cChoice.id);
                    }
                }
            }

            if (cChoice.objectDesignGroups) {
                for (let j = 0; j < cChoice.objectDesignGroups.length; j++) {
                    let dGroup = objectDesignMap.get(cChoice.objectDesignGroups[j]);
                    if (typeof dGroup !== 'undefined') {
                        let elementIndex = dGroup.elements.indexOf(cChoice.id);
                        if (elementIndex === -1) dGroup.elements.push(cChoice.id);
                    }
                }
            }

            choiceMap.set(cChoice.id, {choice: app.rows[index].objects[i], row: app.rows[index]});
            if (cChoice.addons) {
                for (let j = 0; j < cChoice.addons.length; j++) {
                    const addon = cChoice.addons[j];

                    if (addon.isSelectable) {
                        choiceMap.set(addon.id, {choice: app.rows[index].objects[i].addons[j] as SelectableAddon, row: app.rows[index]});
                    }
                }
            }
        }

        if (clone.groups) {
            for (let i = 0; i < clone.groups.length; i++) {
                let group = groupMap.get(clone.groups[i]);
                if (typeof group !== 'undefined') {
                    let elementIndex = group.rowElements.indexOf(clone.id);
                    if (elementIndex === -1) group.rowElements.push(clone.id);
                }
            }
        }

        if (clone.rowDesignGroups) {
            for (let i = 0; i < clone.rowDesignGroups.length; i++) {
                let dGroup = rowDesignMap.get(clone.rowDesignGroups[i]);
                if (typeof dGroup !== 'undefined') {
                    let elementIndex = dGroup.elements.indexOf(clone.id);
                    if (elementIndex === -1) dGroup.elements.push(clone.id);
                }
            }
        }

        if (num === -1) {
            const idx = app.rows.length - 1;
            app.rows[idx].index = idx;
        } else {
            for (let i = num + 1; i < app.rows.length; i++) {
                app.rows[i].index = i;
            }
        }
    }
}

export function deleteRow(row: Row, num: number) {
    function deleteProc() {
        for (let i = 0; i < row.objects.length; i++) {
            const choice = row.objects[i];

            if (choice.backpackBtnRequirement) {
                if (choice.isActive) {
                    app.btnBackpackIsOn -= 1;
                }
                app.hideBackpackBtn -= 1;
            }

            if (choice.groups) {
                for (let j = 0; j < choice.groups.length; j++) {
                    let group = groupMap.get(choice.groups[j]);
                    if (typeof group !== 'undefined') {
                        let elementIndex = group.elements.indexOf(choice.id);
                        if (elementIndex !== -1) group.elements.splice(elementIndex, 1);
                    }
                }
            }
            if (choice.objectDesignGroups) {
                for (let j = 0; j < choice.objectDesignGroups.length; j++) {
                    let dGroup = objectDesignMap.get(choice.objectDesignGroups[j]);
                    if (typeof dGroup !== 'undefined') {
                        let elementIndex = dGroup.elements.indexOf(choice.id);
                        if (elementIndex !== -1) dGroup.elements.splice(elementIndex, 1);
                    }
                }
            }

            activatedMap.delete(choice.id);
            tmpActivatedMap.delete(choice.id);
            choiceMap.delete(choice.id);
        }

        if (row.groups) {
            for (let i = 0; i < row.groups.length; i++) {
                let group = groupMap.get(row.groups[i]);
                if (typeof group !== 'undefined') {
                    let elementIndex = group.rowElements.indexOf(row.id);
                    if (elementIndex !== -1) group.rowElements.splice(elementIndex, 1);
                }
            }
        }
        if (row.rowDesignGroups) {
            for (let i = 0; i < row.rowDesignGroups.length; i++) {
                let dGroup = rowDesignMap.get(row.rowDesignGroups[i]);
                if (typeof dGroup !== 'undefined') {
                    let elementIndex = dGroup.elements.indexOf(row.id);
                    if (elementIndex !== -1) dGroup.elements.splice(elementIndex, 1);
                }
            }
        }

        app.rows.splice(num, 1);
        rowMap.delete(row.id);
        for (let i = num; i < app.rows.length; i++) {
            app.rows[i].index = i;
        }
    }
    if (app.checkDeleteRow) {
        dlgVariables.currentDialog = 'dlgCommon';
        dlgVariables.row = row;
        dlgVariables.context = 'Are you sure you want to delete this row?<br>Be sure to deselect all choices before deleting this row.';
        dlgVariables.title = '';
        dlgVariables.cFunc = (e: CustomEvent) => {
            if (e.detail.action === 'accept') {
                deleteProc();
            }
        }
    } else {
        deleteProc();
    }
}

export function moveRow(from: number, gap: number) {
    const rows = app.rows;
    const index = gap > from ? gap - 1 : gap;
    if (!rows[from] || index === from || index < 0 || index >= rows.length) return;
    const [row] = rows.splice(from, 1);
    rows.splice(index, 0, row);
    for (let i = Math.min(index, from); i <= Math.max(index, from); i++) rows[i].index = i;
    return index;
}

export function moveRowUp(num: number) {
    if (num > 0) {
        [app.rows[num - 1], app.rows[num]] = [app.rows[num], app.rows[num - 1]];
        app.rows[num - 1].index -= 1;
        app.rows[num].index += 1;
    }
}

export function moveRowDown(num: number) {
    if (num < app.rows.length - 1) {
        [app.rows[num], app.rows[num + 1]] = [app.rows[num + 1], app.rows[num]];
        app.rows[num].index -= 1;
        app.rows[num + 1].index += 1;
    }
}

export function addChoice(row: Row, idx = row.objects.length) {
    const id = generateId(0, app.objectIdLength, 'choice');
    row.objects.splice(idx, 0, {
        index: idx,
        id: id,
        title: app.defaultChoiceTitle,
        text: app.defaultChoiceText,
        debugTitle: '',
        image: '',
        template: app.defaultChoiceTemplate,
        objectWidth: app.defaultChoiceWidth,
        isActive: false,
        multipleUseVariable: 0,
        initMultipleTimesMinus: 0,
        selectedThisManyTimesProp: 0,
        requireds: [],
        addons: [],
        scores: [],
        groups: [],
        objectDesignGroups: []
    });
    if (typeof row.groups !== 'undefined' && row.groups.length > 0) {
        for (let i = 0; i < row.groups.length; i++) {
            const group = groupMap.get(row.groups[i]);
            if (typeof group !== 'undefined') {
                row.objects[idx].groups.push(group.id);
                let elementIndex = group.elements.indexOf(id);
                if (elementIndex === -1) group.elements.push(id);
            }
        }
    }
    for (let i = idx + 1; i < row.objects.length; i++) row.objects[i].index = i;
    choiceMap.set(id, {choice: row.objects[idx], row: row});
}

// The target is a gap in the original ordering, before removing the source.
export function moveChoice(source: Row, from: number, target: Row, gap: number) {
    const choice = source.objects[from];
    if (!choice || gap < 0 || gap > target.objects.length || target.isGroupRow || target.isResultRow) return;
    if (source !== target && (choice.isActive || choice.addons.some(a => a.isSelectable && a.isActive))) return;
    const index = source === target && gap > from ? gap - 1 : gap;
    if (source === target && index === from) return;
    source.objects.splice(from, 1);
    target.objects.splice(index, 0, choice);
    source.objects.forEach((item, i) => item.index = i);
    if (source !== target) {
        target.objects.forEach((item, i) => item.index = i);
        choiceMap.set(choice.id, { choice, row: target });
        for (const addon of choice.addons) {
            if (addon.isSelectable) choiceMap.set(addon.id, { choice: addon as SelectableAddon, row: target });
        }
    }
    return index;
}
