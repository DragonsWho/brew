import { type PointType, type ActivatedMap, type ExprNode, type MoreReq, type Requireds } from '../types';
import { evaluate } from '@antv/expr';
import { NUMBER, POINT, CHOICE, GROUP, ROW } from '../constants';
import { type SvelteMap } from 'svelte/reactivity';
import { globalReqMap, variableMap, activatedMap, pointTypeMap, choiceMap, groupMap, rowMap, app, wordMap } from '../state/app.svelte';

export function checkPointEnable(point: PointType) {
    if (point.isNotShownPointBar) {
        if (typeof point.activatedId !== 'undefined' && point.activatedId !== '') {
            const globalReq = globalReqMap.get(point.activatedId);
            const variable = variableMap.get(point.activatedId);
            if (typeof globalReq !== 'undefined') {
                return checkRequirements(globalReq.requireds);
            }
            if (typeof variable !== 'undefined') {
                return variable.isTrue;
            }
            return checkActivated(point.activatedId)
        }
        return false;
    }
    return true;
}
export function checkActivated(str: string, actMap: SvelteMap<string, ActivatedMap> = activatedMap) {
    const [key, val = '0'] = str.split('/ON#');
    const num = parseInt(val);
    if (num > 0) {
        const actNum = actMap.get(key)?.multiple || 0;
        return actNum >= num;
    }
    return actMap.has(key);
}
function getPriority(operator: string, priority: number = 1) {
    switch (operator) {
        case '5':
        case '4':
        case '3':
            return priority * 10 + 1;
        case '2':
        case '1':
        default:
            return priority * 10 + 2;
    }
}
export function evaluateNode(node: number | string | ExprNode): number {
    if (typeof node === 'number') return node;
    if (typeof node === 'string') return Number(node);

    const left = evaluateNode(node.left);
    const right = evaluateNode(node.right);

    switch (node.operator) {
        case '1': return left + right;
        case '2': return left - right;
        case '3': return left * right;
        case '4': return right !== 0 ? left / right : left;
        case '5': return right !== 0 ? left % right : left;
        default: return left;
    }
}
export function getMoreValue(target: number, moreReq?: MoreReq[], aMap: SvelteMap<string, ActivatedMap> = activatedMap) {
    let current: number | ExprNode = target;

    if (moreReq) {
        for (let i = 0; i < moreReq.length; i++) {
            let temp = 0;
            const more = moreReq[i];
            const operator = more.operator || '1';
            const priority = getPriority(operator, more.priority);
            if (more.cmpType === NUMBER && typeof more.points !== 'undefined') {
                temp = more.points;
            } else if (more.cmpType === POINT && typeof more.id !== 'undefined') {
                const point = pointTypeMap.get(more.id);

                if (typeof point !== 'undefined') temp = point.startingSum;
            } else if (more.cmpType === CHOICE && typeof more.id !== 'undefined') {
                const cMap = choiceMap.get(more.id);

                if (typeof cMap !== 'undefined') {
                    const choice = cMap.choice;

                    temp = choice.isSelectableMultiple && choice.isMultipleUseVariable ? choice.multipleUseVariable : Number(choice.isActive);
                }
            } else if (more.cmpType === GROUP && typeof more.selTargets !== 'undefined') {
                for (let i = 0; i < more.selTargets.length; i++) {
                    const group = groupMap.get(more.selTargets[i]);
                    if (typeof group !== 'undefined') {
                        const groupElements = group.elements;
                        for (let j = 0; j < groupElements.length; j++) {
                            if (aMap.has(groupElements[j])) temp += 1;
                        }
                    }
                }
            } else if (more.cmpType === ROW && typeof more.selTargets !== 'undefined') {
                for (let i = 0; i < more.selTargets.length; i++) {
                    const row = rowMap.get(more.selTargets[i]);
                    if (typeof row !== 'undefined') {
                        temp += row.currentChoices;
                    }
                }
            }

            const node: ExprNode = { left: current, operator, right: temp, priority };

            if (typeof current !== 'number' && priority < current.priority) {
                current = { left: current.left, operator: current.operator, right: { left: current.right, operator, right: temp, priority }, priority: current.priority };
            } else {
                current = node;
            }
        }
    }

    return current;
}
export function checkReq(req: Requireds, aMap: SvelteMap<string, ActivatedMap> = activatedMap) {
    if (req.required) {
        switch (req.type) {
            case 'id':
                return checkActivated(req.reqId, aMap);
            case 'points':
            case 'pointCompare':
            case 'selFromGroups':
            case 'selFromRows':
            case 'selFromWhole':
            case 'choice':
                let source = 0;
                let target = 0;

                if (req.type === 'points' || req.type === 'pointCompare') {
                    const point = pointTypeMap.get(req.reqId);

                    if (typeof point !== 'undefined') source = point.startingSum;
                } else if (req.type === 'choice') {
                    const cMap = choiceMap.get(req.reqId);

                    if (typeof cMap !== 'undefined') {
                        const choice = cMap.choice;

                        source = choice.isSelectableMultiple && choice.isMultipleUseVariable ? choice.multipleUseVariable : Number(choice.isActive);
                    }
                } else if (req.type === 'selFromGroups' && req.selGroups) {
                    for (let i = 0; i < req.selGroups.length; i++) {
                        const group = groupMap.get(req.selGroups[i]);
                        if (typeof group !== 'undefined') {
                            const groupElements = group.elements;
                            for (let j = 0; j < groupElements.length; j++) {
                                if (aMap.has(groupElements[j])) source += 1;
                            }
                        }
                    }
                } else if (req.type === 'selFromRows' && req.selRows) {
                    for (let i = 0; i < req.selRows.length; i++) {
                        const row = rowMap.get(req.selRows[i]);
                        if (typeof row !== 'undefined') {
                            source += row.currentChoices;
                        }
                    }
                } else if (req.type === 'selFromWhole') {
                    for (let i = 0; i < app.rows.length; i++) {
                        source += app.rows[i].currentChoices;
                    }
                }

                if (req.cmpType === NUMBER) {
                    target = req.reqPoints;
                } else if (req.cmpType === POINT) {
                    const point = pointTypeMap.get(req.reqId1);

                    if (typeof point !== 'undefined') target = point.startingSum;
                } else if (req.cmpType === GROUP && typeof req.selTargets !== 'undefined') {
                    for (let i = 0; i < req.selTargets.length; i++) {
                        const group = groupMap.get(req.selTargets[i]);
                        if (typeof group !== 'undefined') {
                            const groupElements = group.elements;
                            for (let j = 0; j < groupElements.length; j++) {
                                if (aMap.has(groupElements[j])) target += 1;
                            }
                        }
                    }
                } else if (req.cmpType === ROW && typeof req.selTargets !== 'undefined') {
                    for (let i = 0; i < req.selTargets.length; i++) {
                        const row = rowMap.get(req.selTargets[i]);
                        if (typeof row !== 'undefined') {
                            target += row.currentChoices;
                        }
                    }
                }

                const current: number | ExprNode = getMoreValue(target, req.more, aMap);
                const result = evaluateNode(current);

                switch (req.operator) {
                    case '1':
                        return source > result;
                    case '2':
                        return source >= result;
                    case '3':
                        return source === result;
                    case '4':
                        return source <= result;
                    case '5':
                        return source < result;
                    case '6':
                        return source !== result;
                }
                return false;
            case 'or':
                let orNum = typeof req.orNum === 'undefined' ? 1 : req.orNum;
                let orCount = 0;
                if (req.orRequireds) {
                    for (let i = 0; i < req.orRequireds.length; i++) {
                        const orReq = req.orRequireds[i];
                        if (checkReq(orReq, aMap)) orCount++;
                    }
                }
                return orCount >= orNum;
            case 'gid':
                const globalReq = globalReqMap.get(req.reqId);
                if (typeof globalReq !== 'undefined' && typeof app.globalRequirements !== 'undefined') {
                    return checkRequirements(globalReq.requireds, aMap);
                }
                return false;
            case 'word':
                const word = wordMap.get(req.reqId);
                if (typeof word !== 'undefined') {
                    let orCount = 0;
                    for (let i = 0; i < req.orRequired.length; i++) {
                        let orReq = req.orRequired[i].req;
                        if (typeof orReq !== 'undefined' && word.replaceText === orReq) orCount++;
                    }
                    return orCount >= 1;
                }
                return false;
            case 'custom':
                const expression = req.reqId.replace(/\{([^:{}]+):([^{}]+)\}/g, (_, type, vStr) => {
                    switch (type) {
                        case 'point': {
                            const point = pointTypeMap.get(vStr);
                            if (typeof point !== 'undefined') return `${point.startingSum}`;
                            break;
                        }
                        case 'choice': {
                            const cMap = choiceMap.get(vStr);
                            if (typeof cMap !== 'undefined') {
                                const choice = cMap.choice;

                                return choice.isSelectableMultiple && choice.isMultipleUseVariable ? `${choice.multipleUseVariable}` : `${Number(choice.isActive)}`;
                            }
                            break;
                        }
                        case 'row': {
                            const row = rowMap.get(vStr);
                            if (typeof row !== 'undefined') return `${row.currentChoices}`;
                            break;
                        }
                        case 'word': {
                            const word = wordMap.get(vStr);
                            if (typeof word !== 'undefined') return `"${word.replaceText}"`;
                            break;
                        }
                        case 'variable': {
                            const variable = variableMap.get(vStr);
                            if (typeof variable !== 'undefined') return `${Number(variable.isTrue)}`;
                            break;
                        }
                        case 'req': {
                            const req = globalReqMap.get(vStr);
                            if (typeof req !== 'undefined') return `${Number(checkRequirements(req.requireds, aMap))}`;
                            break;
                        }
                    }
                    return '0';
                });
                try {
                    return !!evaluate(expression);
                } catch (err) {
                    console.warn(err);
                    return false;
                }
        }
    } else {
        switch (req.type) {
            case 'id':
                return !checkActivated(req.reqId, aMap);
            case 'or':
                let orNum = typeof req.orNum === 'undefined' ? 1 : req.orNum;
                let orCount = 0;
                if (req.orRequireds) {
                    for (let i = 0; i < req.orRequireds.length; i++) {
                        let orReq = req.orRequireds[i];
                        if (checkReq(orReq, aMap)) orCount++;
                    }
                    return orCount < req.orRequireds.length - orNum + 1;
                }
            case 'gid':
                const globalReq = globalReqMap.get(req.reqId);
                if (typeof globalReq !== 'undefined' && typeof app.globalRequirements !== 'undefined') {
                    return !checkRequirements(globalReq.requireds, aMap);
                }
                return false;
            case 'word':
                const word = wordMap.get(req.reqId);
                if (typeof word !== 'undefined') {
                    for (let i = 0; i < req.orRequired.length; i++) {
                        let orReq = req.orRequired[i].req;
                        if (typeof orReq !== 'undefined' && word.replaceText === orReq) return true;
                    }
                }
                return false;
        }
    }
    return false;
}
export function checkRequirements(requireds: Requireds[], actMap: SvelteMap<string, ActivatedMap> = activatedMap): boolean {
    if (typeof requireds === 'undefined') return true;
    
    let result = true;
    for (let i = 0; i < requireds.length; i++) {
        const req = requireds[i];
        let subResult = true;

        if (typeof req.requireds !== 'undefined') {
            for (let j = 0; j < req.requireds.length; j++) {
                subResult = subResult && checkReq(req.requireds[j], actMap);
            }
        }
        if (subResult) result = result && checkReq(requireds[i], actMap);
    }
    return result;
}
