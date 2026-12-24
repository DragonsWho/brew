import { t } from './words.svelte';
import { plainText } from '$core/store/text/html';
import type { Choice, Row } from '$core/store/types';
import { pointTypeMap, groupMap, rowMap, globalReqMap, objectDesignMap, sfxMap, wordMap, choiceMap, variableMap } from '$core/store/state/app.svelte';

export function getPointTypeLabel(str: string) {
    const pointType = pointTypeMap.get(str);
    if (typeof pointType !== 'undefined') {
        return `${pointType.id} | ${pointType.name}`;
    }
    return '';
}
export function getGroupLabel(str: string) {
    const group = groupMap.get(str);
    if (typeof group !== 'undefined') {
        return `${group.id} | ${group.name}`;
    }
    return '';
}
export function getRowLabel(str: string) {
    const row = rowMap.get(str);
    if (typeof row !== 'undefined') {
        return `${row.id} | ${row.debugTitle ? row.debugTitle : ''} ${plainText(row.title)}`;
    }
    return '';
}
export function getGlobalReqLabel(str: string) {
    const globalReq = globalReqMap.get(str);
    if (typeof globalReq !== 'undefined') {
        return `${globalReq.id} | ${globalReq.name}`;
    }
    return '';
}
export function getDesignLabel(str: string) {
    const group = objectDesignMap.get(str);
    if (typeof group !== 'undefined') {
        return `${group.id} | ${group.name}`;
    }
    return '';
}
export function getSfxLabel(str: string) {
    const sfx = sfxMap.get(str);
    if (typeof sfx !== 'undefined') {
        return `${sfx.id} | ${sfx.name}`;
    }
    return '';
}
export function getWordLabel(str: string) {
    const word = wordMap.get(str);
    if (typeof word !== 'undefined') {
        return word.id;
    }
    return '';
}
export function getChoiceAndVariableLabel(str: string) {
    const cMap = choiceMap.get(str);
    if (typeof cMap !== 'undefined') {
        const choice = cMap.choice;
        return `${choice.id} | ${choice.debugTitle ? choice.debugTitle : ''} ${plainText(choice.title)}`;
    }

    const variable = variableMap.get(str);
    if (typeof variable !== 'undefined') {
        return variable.id;
    }
    return '';
}

/** What an author calls it: its title, else what can be read in it. */
export const rowName = (row: Row) => plainText(row.title).trim() || row.debugTitle || shortened(plainText(row.titleText)) || shortened(row.objects.map((x) => plainText(x.title).trim()).filter(Boolean).join(', ')) || t('Untitled row');
export const choiceName = (choice: Choice) => plainText(choice.title).trim() || choice.debugTitle || shortened(plainText(choice.text)) || t('Untitled choice');
const shortened = (text: string) => text.trim().length > 46 ? text.trim().slice(0, 44).trimEnd() + '…' : text.trim();
