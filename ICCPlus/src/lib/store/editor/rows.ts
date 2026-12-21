import { app, groupMap } from '$core/store/state/app.svelte';
import { dlgVariables } from '$core/store/state/ui.svelte';
import { menuVariables } from '$lib/store/editor/state.svelte';
import { insertChoice, insertRow, moveChoices, removeRow } from '$lib/store/editor/objects';
import { removeAnchor, showSnack } from '$lib/store/editor/ui-misc';
import { clearClipboard } from '$lib/store/editor/clipboard';
import { exportData } from '$lib/store/editor/import-export';
import type { Row } from '$core/store/types';
import { tick } from 'svelte';

// Row commands of the creator. `list` is app.rows or app.backpack; the bookkeeping is in objects.ts.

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

export function cloneRow(row: Row, num: number, list = app.rows) {
    insertRow(list, row, num + 1);
}

/** An empty row in the author's default look, at `index` (-1: at the end). */
export function createNewRow(index: number, list = app.rows) {
    const inBackpack = list === app.backpack;
    insertRow(list, {
        index: 0,
        id: '',
        title: app.defaultRowTitle,
        titleText: app.defaultRowText,
        debugTitle: '',
        objectWidth: inBackpack ? 'col-md-3' : app.defaultRowWidth,
        image: '',
        template: inBackpack ? 1 : app.defaultRowTemplate,
        isButtonRow: false,
        buttonType: true,
        buttonId: '',
        buttonText: 'Click',
        buttonRandom: false,
        buttonRandomNumber: 1,
        isResultRow: inBackpack,
        resultGroupId: '',
        isInfoRow: inBackpack,
        defaultAspectWidth: 1,
        defaultAspectHeight: 1,
        allowedChoices: inBackpack ? 0 : app.defaultRowAllowedChoices,
        currentChoices: 0,
        ...(!inBackpack && { rowJustify: app.defaultRowJustify }),
        requireds: [],
        isEditModeOn: false,
        isRequirementOpen: false,
        objects: [],
        rowDesignGroups: []
    }, index === -1 ? undefined : index);
}

export function copyRow(row: Row) {
    if (typeof app.tmpRow === 'undefined') app.tmpRow = [];
    app.tmpRow.length = 0;
    app.tmpRow.push(JSON.parse(JSON.stringify(row)));
    showSnack('Copied to clipboard.');
}

export function pasteAction(e: MouseEvent, num: number) {
    e.preventDefault();
    pasteRow(num);
    (e.currentTarget as HTMLElement)?.blur();
}

export function pasteRow(num: number) {
    if (!app.tmpRow?.length) showSnack('The clipboard is empty.');
    else insertRow(app.rows, app.tmpRow[0], num === -1 ? undefined : num + 1);
}

export function deleteRow(row: Row, num: number, list = app.rows) {
    if (!app.checkDeleteRow) {
        removeRow(list, num);
        return;
    }
    dlgVariables.currentDialog = 'dlgCommon';
    dlgVariables.row = row;
    dlgVariables.context = 'Are you sure you want to delete this row?<br>Be sure to deselect all choices before deleting this row.';
    dlgVariables.title = '';
    dlgVariables.cFunc = (e: CustomEvent) => {
        if (e.detail.action === 'accept') removeRow(list, num);
    };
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

function swapRows(list: Row[], num: number) {
    if (num < 0 || num + 1 >= list.length) return;
    [list[num], list[num + 1]] = [list[num + 1], list[num]];
    list[num].index = num;
    list[num + 1].index = num + 1;
}
export const moveRowUp = (num: number, list = app.rows) => swapRows(list, num - 1);
export const moveRowDown = (num: number, list = app.rows) => swapRows(list, num);

// New single choice at `idx` (default: the end of the row); it joins the row's groups.
export function addChoice(row: Row, idx = row.objects.length) {
    insertChoice(row, {
        index: idx,
        id: '',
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
        groups: (row.groups ?? []).filter((id) => groupMap.has(id)),
        objectDesignGroups: []
    }, idx);
}

// The target is a gap in the original ordering, before removing the source.
export function moveChoice(source: Row, from: number, target: Row, gap: number) {
    const choice = source.objects[from];
    if (!choice || gap < 0 || gap > target.objects.length || target.isGroupRow || target.isResultRow) return;
    if (source !== target && (choice.isActive || choice.addons.some(a => a.isSelectable && a.isActive))) return;
    const index = source === target && gap > from ? gap - 1 : gap;
    if (source === target && index === from) return;
    moveChoices(source, from, 1, target, index);
    return index;
}
