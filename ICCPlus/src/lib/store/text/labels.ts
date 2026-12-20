import { type Requireds, type ExprNode, type PointType, type Row, type ChoiceMap, type Group, type Variable, type Word, type RowDesignGroup, type ObjectDesignGroup, type GlobalRequirement } from '../types';
import { type SvelteMap } from 'svelte/reactivity';
import { activatedMap, rowMap, variableMap, choiceMap, app, pointTypeMap, groupMap, wordMap, rowDesignMap, objectDesignMap, scoreSet, globalReqMap, sfxMap } from '../state/app.svelte';
import { getMoreValue, evaluateNode } from '../engine/requirements';

export function getSelectedObjectId() {
    let result: string[] = [];

    for (const [id, val] of activatedMap) {
        if (val.isRowButton) {
            const rMap = rowMap.get(id);

            if (typeof rMap !== 'undefined') {
                let text = `${id}/RP#${val.rndPoint}/NUM#${val.pointNum}`;

                result.push(text);
            }
        } else if (val.isVariable) {
            const vMap = variableMap.get(id);

            if (typeof vMap !== 'undefined') {
                result.push(id);
            }
        } else {
            const cMap = choiceMap.get(id);

            if (typeof cMap !== 'undefined') {
                const aChoice = cMap.choice;
                let text = id;
                let rnd: string[] = [];

                if (val.multiple === 0) {
                    for (let i = 0; i < aChoice.scores.length; i++) {
                        const score = aChoice.scores[i];

                        if (score.isRandom && score.setValue) {
                            rnd.push(`${i}:${score.value}`);
                        }
                    }

                    if (rnd.length > 0) {
                        text += `/RS#${rnd.join('/AND#')}`;
                    }

                    if (aChoice.isActivateRandom && aChoice.activatedRandom) {
                        text += `/RND#${aChoice.activatedRandom.join('/AND#').replace(/\/ON#/g, '/RON#')}`;
                    }
                    
                    if (aChoice.textfieldIsOn && aChoice.customTextfieldIsOn && typeof aChoice.wordChangeSelect !== 'undefined') {
                        text += `/WORD#${aChoice.wordChangeSelect.replace(/,/g, '/CHAR#')}`;
                    }
                    
                    if (aChoice.isImageUpload && aChoice.image !== aChoice.defaultImage) {
                        text += `/IMG#${aChoice.image.replace(/,/g, '/CHAR#')}`;
                    }

                    result.push(text);
                } else {
                    text += `/ON#${val.multiple}`;

                    for (let i = 0; i < aChoice.scores.length; i++) {
                        const score = aChoice.scores[i];

                        if (score.isRandom && score.setValue) {
                            rnd.push(`${i}:${score.value}`);
                        }
                    }

                    if (rnd.length > 0) {
                        text += `/RS#${rnd.join('/AND#')}`;
                    }
                    
                    if (aChoice.isActivateRandom && aChoice.activatedRandomMul) {
                        text += `/RND#${aChoice.activatedRandomMul.flat(2).join('/AND#').replace(/\/ON#/g, '/RON#')}`;
                    }

                    result.push(text);
                }
            }
        }
    }

    return result.join(',');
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
        const tempDiv = document.createElement('div');
        
        tempDiv.innerHTML = choice.title;
        
        return `${choice.id} | ${choice.debugTitle ? choice.debugTitle : ''} ${tempDiv.textContent}`;
    }
    return '';
}
function getReqText(req: Requireds): string {
    switch (req.type) {
        case 'id': {
            const id = req.reqId.split('/ON#');
            const cMap = choiceMap.get(id[0]);
            if (typeof cMap !== 'undefined') {
                const thisChoice = cMap.choice;

                return `${id.length > 1 ? `${id[1]} ` : ''}${thisChoice.title}`;
            }
            break;
        }
        case 'or': {
            const val = [];
            if (typeof req.orRequireds !== 'undefined') {
                for (let i = 0 ; i < req.orRequireds.length; i++) {
                    val.push(getReqText(req.orRequireds[i]));
                }
            }
            if (app.orderOrReqText === '1') {
                return `${val.join(', ')} ${typeof req.orNum !== 'undefined' ? `${app.defaultOrReq} ${req.orNum}` : `${app.defaultOrReq} 1`}`;
            } else {
                return `${typeof req.orNum !== 'undefined' ? `${req.orNum} ${app.defaultOrReq}` : `1 ${app.defaultOrReq}`} ${val.join(', ')}`;
            }
        }
        case 'points': {
            const point = pointTypeMap.get(req.reqId);
            if (typeof point !== 'undefined') {
                const current: number | ExprNode = getMoreValue(req.reqPoints, req.more);
                const result = evaluateNode(current);

                return `${result} ${point.name}`;
            }
            break;
        }
        case 'choice': {
            const cMap = choiceMap.get(req.reqId);

            if (typeof cMap !== 'undefined') {
                const current: number | ExprNode = getMoreValue(req.reqPoints, req.more);
                const result = evaluateNode(current);

                return `${result} ${cMap.choice.title}`;
            }
            break;
        }
        case 'selFromGroups':
        case 'selFromRows': {
            const val = [];

            if (req.type === 'selFromGroups' && typeof req.selGroups !== 'undefined') {
                for (let i = 0; i < req.selGroups.length; i++) {
                    const id = req.selGroups[i];
                    const thisGroup = groupMap.get(id);
                    if (typeof thisGroup !== 'undefined') {
                        val.push(thisGroup.name);
                    }
                }
            } else if (req.type === 'selFromRows' && typeof req.selRows !== 'undefined') {
                for (let i = 0; i < req.selRows.length; i++) {
                    const id = req.selRows[i];
                    const thisRow = rowMap.get(id);
                    if (typeof thisRow !== 'undefined') {
                        val.push(thisRow.title);
                    }
                }
            }

            const current: number | ExprNode = getMoreValue(req.reqPoints, req.more);
            const result = evaluateNode(current);

            if (app.orderSelReqText === '1') {
                return `${val.join(', ')} ${app.defaultOrReq} ${result}`;
            } else {
                return `${result} ${app.defaultOrReq} ${val.join(', ')}`;
            }
        }
        case 'selFromWhole': {
            const current: number | ExprNode = getMoreValue(req.reqPoints, req.more);
            const result = evaluateNode(current);

            if (app.orderSelReqText === '1') {
                return `${app.defaultOrReq} ${result}`;
            } else {
                return `${result} ${app.defaultOrReq}`;
            }
        }
    }
    return '';
}
export function getChoiceTitle(req: Requireds) {
    if (req.customTextIsOn) {
        return typeof req.customText !== 'undefined' ? req.customText : '';
    }

    return `${req.beforeText} ${getReqText(req)} ${req.afterText}`;
}
function checkInitId(id: string) {
    return rowMap.has(id) || choiceMap.has(id) || wordMap.has(id) || pointTypeMap.has(id) || rowDesignMap.has(id) || objectDesignMap.has(id) || groupMap.has(id) || variableMap.has(id) || scoreSet.has(id) || globalReqMap.has(id) || sfxMap.has(id);
}
export function generateId(repeated: number, strLength: number, type: string) {
    const str = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let id = app.addPrefix ? `${type}-` : '';
    for (var o = 0; o < strLength; o++) {
        id += str.charAt(Math.floor(Math.random() * str.length));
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
