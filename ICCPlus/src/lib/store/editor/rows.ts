import { t } from './words.svelte';
import { app, choiceMap, groupMap, objectWidths } from '$core/store/state/app.svelte';
import { dlgVariables } from '$core/store/state/ui.svelte';
import { copyOf, insertChoice, insertRow, moveChoices, removeChoice, removeRow, renumber } from '$lib/store/editor/objects';
import { openMenu, showSnack } from '$lib/store/editor/ui-misc';
import { clearClipboard, leftOut } from '$lib/store/editor/clipboard';
import { foreignId, settle, shareClip } from '$lib/store/editor/shared-clip';
import { exportData } from '$lib/store/editor/import-export';
import { lab } from '$lib/creator/lab/flags.svelte';
import type { Choice, Row } from '$core/store/types';

// Row commands of the creator. `list` is app.rows or app.backpack; the bookkeeping is in objects.ts.

export function rowContext(e: MouseEvent, row: Row, num: number) {
    openMenu(e, {
        copy: () => copyRow(row), paste: () => pasteRow(num + 1), clear: () => clearClipboard(0), export: () => exportData(row, 'row'),
        importType: 'row', importNum: num + 1,
    });
}

export function cloneChoice(row: Row, choice: Choice, at: number) {
    insertChoice(row, choice, at);
    if (!lab('demo-game')) return;
    app.tmpChoice = [copyOf(choice)]; // as with rows
    shareClip('tmpChoice', app.tmpChoice);
}
/** Without the question of the settings. */
export function dropChoice(row: Row, at: number) {
    removeChoice(row, at);
    showSnack(t('Deleted. Ctrl+Z brings it back.'));
}
export function dropRow(list: Row[], at: number) {
    removeRow(list, at);
    showSnack(t('Deleted. Ctrl+Z brings it back.'));
}

export function cloneRow(row: Row, num: number, list = app.rows) {
    insertRow(list, row, num + 1);
    if (!lab('demo-game')) return;
    app.tmpRow = [copyOf(row)]; // and for another tab
    shareClip('tmpRow', app.tmpRow);
}

/** An empty row in the author's default look, at `index` (-1: at the end). */
export function createNewRow(index: number, list = app.rows) {
    const inBackpack = list === app.backpack;
    if (!app.rows.length && lab('readable-ids')) app.editorReadableIds = true;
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
    app.tmpRow = [copyOf(row)];
    shareClip('tmpRow', app.tmpRow);
    showSnack(t('Copied to clipboard.'));
}

export function pasteAction(e: MouseEvent, num: number) {
    e.preventDefault();
    pasteRow(num);
    (e.currentTarget as HTMLElement)?.blur();
}

/** `at`: the place it takes; what is there moves down. */
export function pasteRow(at: number) {
    if (!app.tmpRow?.length) return showSnack(t('The clipboard is empty.'));
    const rows = copyOf(app.tmpRow);
    leftOut(settle(rows));
    insertRow(app.rows, rows[0], at, foreignId());
}

export function deleteRow(row: Row, num: number, list = app.rows) {
    if (!app.checkDeleteRow) {
        dropRow(list, num);
        return;
    }
    dlgVariables.currentDialog = 'dlgCommon';
    dlgVariables.row = row;
    dlgVariables.context = 'Are you sure you want to delete this row?<br>Be sure to deselect all choices before deleting this row.';
    dlgVariables.title = '';
    dlgVariables.cFunc = (e: CustomEvent) => {
        if (e.detail.action === 'accept') dropRow(list, num);
    };
}

export function deleteChoice(row: Row, choice: Choice) {
    // A result row shows choices of other rows.
    const remove = () => dropChoice(choiceMap.get(choice.id)?.row ?? row, choice.index);
    if (!app.checkDeleteObject) return remove();
    dlgVariables.currentDialog = 'dlgCommon';
    dlgVariables.row = row;
    dlgVariables.context = 'Are you sure you want to delete this choice?<br>Be sure to deselect this choice before delete.';
    dlgVariables.title = '';
    dlgVariables.cFunc = (e: CustomEvent) => {
        if (e.detail.action === 'accept') remove();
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

export const SORTS = [
    { text: 'Object Width - Biggest to smallest.', value: '1' }, { text: 'Object Width - Smallest to Biggest.', value: '2' },
    { text: 'Text Length - Longest to Shortest.', value: '3' }, { text: 'Text Length - Shortest to Longest.', value: '4' },
];
export function sortCards(row: Row, by: string) {
    const order = new Map(objectWidths.map((item, index) => [item.value, index]));
    const width = (choice: Choice) => order.get(choice.objectWidth) ?? objectWidths.length;
    if (by === '1') row.objects.sort((a, b) => width(b) - width(a));
    else if (by === '2') row.objects.sort((a, b) => width(a) - width(b));
    else if (by === '3') row.objects.sort((a, b) => b.text.length - a.text.length);
    else if (by === '4') row.objects.sort((a, b) => a.text.length - b.text.length);
    renumber(row.objects);
}
