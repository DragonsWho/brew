// What a group of cards is for. By itself it does nothing: these are the places of the game that name it.
import { app, groupMap } from '$core/store/state/app.svelte';
import type { Choice, Row } from '$core/store/types';
import { createNewRow } from './rows';

export type GroupUse = { how: 'needs' | 'takes' | 'drops' | 'prices' | 'shows' | 'other'; item: Row | Choice };
const HOW: Record<string, GroupUse['how']> = { selGroups: 'needs', activateThisChoice: 'takes', deactivateThisChoice: 'drops', discountGroups: 'prices', changeTemplatesList: 'other', changeWidthList: 'other' };

export function usesOfGroup(id: string): GroupUse[] {
    const uses: GroupUse[] = [];
    const names = (value: unknown) => (typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : []).some((one) => typeof one === 'string' && one.split('/ON#')[0] === id);
    function look(node: any, item: Row | Choice) {
        for (const key in node) {
            const value = node[key];
            if (!value || key === 'objects') continue;
            if (HOW[key]) { if (names(value) && !uses.some((one) => one.item === item && one.how === HOW[key])) uses.push({ how: HOW[key], item }); }
            else if (typeof value === 'object') look(value, item);
        }
    }
    for (const row of [...app.rows, ...app.backpack]) {
        if ((row.isResultRow || row.isGroupRow) && row.resultGroupId === id) uses.push({ how: 'shows', item: row });
        look(row, row);
        for (const choice of row.objects) look(choice, choice);
    }
    return uses;
}

/** A section at the end of the game with what the player took from the group. */
export function addResultRow(id: string): Row {
    createNewRow(-1);
    const row = app.rows[app.rows.length - 1];
    return Object.assign(row, { title: groupMap.get(id)?.name ?? '', titleText: '', isButtonRow: false, isResultRow: true, isGroupRow: false, isInfoRow: false, resultGroupId: id });
}
