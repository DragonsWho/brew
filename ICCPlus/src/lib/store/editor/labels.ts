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
        const tempDiv = document.createElement('div');
        
        tempDiv.innerHTML = row.title;
        return `${row.id} | ${row.debugTitle ? row.debugTitle : ''} ${tempDiv.textContent}`;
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
        const tempDiv = document.createElement('div');
        
        tempDiv.innerHTML = choice.title;
        
        return `${choice.id} | ${choice.debugTitle ? choice.debugTitle : ''} ${tempDiv.textContent}`;
    }

    const variable = variableMap.get(str);
    if (typeof variable !== 'undefined') {
        return variable.id;
    }
    return '';
}
