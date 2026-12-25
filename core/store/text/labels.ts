import { talkEntries } from '../engine/talk';
import { plainText } from './html';
import { type Requireds, type PointType, type Row, type ChoiceMap, type Group, type Variable, type Word, type RowDesignGroup, type ObjectDesignGroup, type GlobalRequirement } from '../types';
import { type SvelteMap } from 'svelte/reactivity';
import { activatedMap, rowMap, variableMap, choiceMap, app, pointTypeMap, groupMap, wordMap, rowDesignMap, objectDesignMap, scoreSet, globalReqMap, sfxMap } from '../state/app.svelte';
import { getMoreValue, evaluateNode } from '../engine/requirements';

/** The build as text ("Export/Import Choices"): what is active, in the order it was activated. */
export function getSelectedObjectId() {
    const result: string[] = [];

    for (const [id, val] of activatedMap) {
        if (val.isRowButton) {
            if (rowMap.has(id)) result.push(`${id}/RP#${val.rndPoint}/NUM#${val.pointNum}`);
        } else if (val.isVariable) {
            if (variableMap.has(id)) result.push(id);
        } else {
            const choice = choiceMap.get(id)?.choice;
            if (choice) result.push(choiceEntry(id, choice, val.multiple));
        }
    }

    return [...result, ...talkEntries()].join(',');
}
function choiceEntry(id: string, choice: ChoiceMap['choice'], multiple: number) {
    const isSingle = multiple === 0;
    let text = isSingle ? id : `${id}/ON#${multiple}`;

    const rolled = choice.scores.flatMap((score, i) => score.isRandom && score.setValue ? [`${i}:${score.value}`] : []);
    if (rolled.length > 0) text += `/RS#${rolled.join('/AND#')}`;

    const random = isSingle ? choice.activatedRandom : choice.activatedRandomMul?.flat(2);
    if (choice.isActivateRandom && random) text += `/RND#${random.join('/AND#').replace(/\/ON#/g, '/RON#')}`;

    if (!isSingle) return text;
    if (choice.textfieldIsOn && choice.customTextfieldIsOn && typeof choice.wordChangeSelect !== 'undefined') {
        text += `/WORD#${choice.wordChangeSelect.replace(/,/g, '/CHAR#')}`;
    }
    if (choice.isImageUpload && choice.image !== choice.defaultImage) {
        text += `/IMG#${choice.image.replace(/,/g, '/CHAR#')}`;
    }
    return text;
}
export function getTimestamp() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    return `${yyyy}-${mm}-${dd}_${hh}-${mi}-${ss}`;
}
export function getChoiceLabel(str: string) {
    const cMap = choiceMap.get(str);
    if (typeof cMap !== 'undefined') {
        const choice = cMap.choice;
        return `${choice.id} | ${choice.debugTitle ? choice.debugTitle : ''} ${plainText(choice.title)}`;
    }
    return '';
}
export function getReqText(req: Requireds): string {
    const needed = () => evaluateNode(getMoreValue(req.reqPoints, req.more));

    switch (req.type) {
        case 'id': {
            const [id, times] = req.reqId.split('/ON#');
            const choice = choiceMap.get(id)?.choice;
            return choice ? `${typeof times !== 'undefined' ? `${times} ` : ''}${choice.title}` : '';
        }
        case 'or': {
            const texts = (req.orRequireds ?? []).map(getReqText).join(', ');
            const num = typeof req.orNum !== 'undefined' ? req.orNum : 1;
            return app.orderOrReqText === '1' ? `${texts} ${app.defaultOrReq} ${num}` : `${num} ${app.defaultOrReq} ${texts}`;
        }
        case 'points': {
            const point = pointTypeMap.get(req.reqId);
            return point ? `${needed()} ${point.name}` : '';
        }
        case 'choice': {
            const choice = choiceMap.get(req.reqId)?.choice;
            return choice ? `${needed()} ${choice.title}` : '';
        }
        case 'selFromGroups':
        case 'selFromRows': {
            const names = req.type === 'selFromGroups'
                ? (req.selGroups ?? []).filter((id) => groupMap.has(id)).map((id) => groupMap.get(id)!.name)
                : (req.selRows ?? []).filter((id) => rowMap.has(id)).map((id) => rowMap.get(id)!.title);
            const texts = names.join(', ');
            return app.orderSelReqText === '1' ? `${texts} ${app.defaultOrReq} ${needed()}` : `${needed()} ${app.defaultOrReq} ${texts}`;
        }
        case 'selFromWhole':
            return app.orderSelReqText === '1' ? `${app.defaultOrReq} ${needed()}` : `${needed()} ${app.defaultOrReq}`;
    }
    return '';
}
export function getChoiceTitle(req: Requireds) {
    if (req.customTextIsOn) {
        return typeof req.customText !== 'undefined' ? req.customText : '';
    }

    return `${req.beforeText} ${getReqText(req)} ${req.afterText}`;
}
export function checkInitId(id: string) {
    return rowMap.has(id) || choiceMap.has(id) || wordMap.has(id) || pointTypeMap.has(id) || rowDesignMap.has(id) || objectDesignMap.has(id) || groupMap.has(id) || variableMap.has(id) || scoreSet.has(id) || globalReqMap.has(id) || sfxMap.has(id);
}
let random: (() => number) | undefined;
/** Ids that a file lacks are the same each time it is opened: a build knows prices by them (known-issues #50). */
export function withSameIds(work: () => void) {
    let seed = 7;
    random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    try { work(); } finally { random = undefined; }
}
export function generateId(repeated: number, strLength: number, type: string) {
    const str = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let id = app.addPrefix ? `${type}-` : '';
    for (var o = 0; o < strLength; o++) {
        id += str.charAt(Math.floor((random ?? Math.random)() * str.length));
    }
    if (checkInitId(id)) {
        if (repeated > 2) {
            return generateId(0, ++strLength, type);
        } else {
            return generateId(++repeated, strLength, type);
        }
    } else {
        return id;
    }
}
export function checkDupId(id: string, dataMap: SvelteMap<string, PointType | Row | ChoiceMap | Group | Variable | Word | RowDesignGroup | ObjectDesignGroup | GlobalRequirement> | Set<string>) {
    if (dataMap.has(id)) {
        const tempId = `${id}_dup`;
        return checkDupId(tempId, dataMap);
    }
    return id;
}
