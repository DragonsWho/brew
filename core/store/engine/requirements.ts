import { type PointType, type ActivatedMap, type ExprNode, type MoreReq, type Requireds, type Score } from '../types';
import { evalFormula } from './formula';
import { NUMBER, POINT, CHOICE, GROUP, ROW } from '../constants';
import { type SvelteMap } from 'svelte/reactivity';
import { isCounted } from './targets';
import { globalReqMap, variableMap, activatedMap, pointTypeMap, choiceMap, groupMap, rowMap, app, wordMap } from '../state/app.svelte';

type ActiveMap = SvelteMap<string, ActivatedMap>;

/** Is the point type shown in the point bar? */
export function checkPointEnable(point: PointType) {
    if (!point.isNotShownPointBar) return true;
    if (!point.activatedId) return false;
    return globalReqMap.has(point.activatedId) ? checkGlobal(point.activatedId, activatedMap) ?? false
        : variableMap.get(point.activatedId)?.isTrue ?? checkActivated(point.activatedId);
}
/** Whether the player sees the score on its card, requirements of the score aside. */
export function isScoreShown(score: Score) {
    if (!score.showScore) return false;
    const point = pointTypeMap.get(score.id);
    if (!point?.isNotShownObjects) return true;
    const id = point.activatedId;
    if (!id) return false;
    const globalReq = globalReqMap.get(id);
    if (globalReq) return checkRequirements(globalReq.requireds);
    const variable = variableMap.get(id);
    return variable ? variable.isTrue : checkActivated(id);
}
export function checkActivated(str: string, actMap: ActiveMap = activatedMap) {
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
const sumOf = (id?: string) => pointTypeMap.get(id!)?.startingSum ?? 0;
function usesOf(id?: string) {
    const choice = choiceMap.get(id!)?.choice;
    return !choice ? 0 : isCounted(choice) ? choice.multipleUseVariable : Number(choice.isActive);
}
function selectedInGroups(ids: string[] | undefined, aMap: ActiveMap) {
    let n = 0;
    for (const id of ids ?? []) for (const element of groupMap.get(id)?.elements ?? []) if (aMap.has(element)) n += 1;
    return n;
}
function selectedInRows(ids?: string[]) {
    let n = 0;
    for (const id of ids ?? []) n += rowMap.get(id)?.currentChoices ?? 0;
    return n;
}

/** The right side of a comparison with its further terms ("+ points", "× choice", …). */
export function getMoreValue(target: number, moreReq?: MoreReq[], aMap: ActiveMap = activatedMap) {
    let current = target as number | ExprNode;

    for (const more of moreReq ?? []) {
        const operator = more.operator || '1';
        const priority = getPriority(operator, more.priority);
        let right = 0;
        switch (more.cmpType) {
            case NUMBER: right = more.points ?? 0; break;
            case POINT: right = sumOf(more.id); break;
            case CHOICE: right = usesOf(more.id); break;
            case GROUP: right = selectedInGroups(more.selTargets, aMap); break;
            case ROW: right = selectedInRows(more.selTargets); break;
        }

        current = typeof current !== 'number' && priority < current.priority
            ? { ...current, right: { left: current.right, operator, right, priority } }
            : { left: current, operator, right, priority };
    }
    return current;
}

function leftSide(req: Requireds, aMap: ActiveMap) {
    switch (req.type) {
        case 'choice': return usesOf(req.reqId);
        case 'selFromGroups': return selectedInGroups(req.selGroups, aMap);
        case 'selFromRows': return selectedInRows(req.selRows);
        case 'selFromWhole': return app.rows.reduce((n, row) => n + row.currentChoices, 0);
        default: return sumOf(req.reqId);
    }
}
function rightSide(req: Requireds, aMap: ActiveMap) {
    switch (req.cmpType) {
        case NUMBER: return req.reqPoints;
        case POINT: return sumOf(req.reqId1);
        case GROUP: return selectedInGroups(req.selTargets, aMap);
        case ROW: return selectedInRows(req.selTargets);
        default: return 0;
    }
}
/** What a comparison compares, as it is now. */
export const sidesOf = (req: Requireds, aMap: ActiveMap = activatedMap) => [leftSide(req, aMap), evaluateNode(getMoreValue(rightSide(req, aMap), req.more, aMap))];
function compare(req: Requireds, aMap: ActiveMap) {
    const [left, right] = sidesOf(req, aMap);
    switch (req.operator) {
        case '1': return left > right;
        case '2': return left >= right;
        case '3': return left === right;
        case '4': return left <= right;
        case '5': return left < right;
        case '6': return left !== right;
        default: return false;
    }
}

const open = new Set<string>(); // being checked now: a global requirement that needs itself is not met, instead of an endless recursion
function checkGlobal(id: string, aMap: ActiveMap): boolean | undefined {
    const requireds = globalReqMap.get(id)?.requireds;
    if (!requireds || open.has(id)) return undefined;
    open.add(id);
    try {
        return checkRequirements(requireds, aMap);
    } finally {
        open.delete(id);
    }
}

/** "{point:id} > 3 && {choice:id}": every name in braces becomes its value, an unknown one 0. */
function checkExpression(text: string, aMap: ActiveMap) {
    const expression = text.replace(/\{([^:{}]+):([^{}]+)\}/g, (_, type, id) => {
        switch (type) {
            case 'point': return `${sumOf(id)}`;
            case 'choice': return `${usesOf(id)}`;
            case 'row': return `${selectedInRows([id])}`;
            case 'word': return JSON.stringify(wordMap.get(id)?.replaceText) ?? '0';
            case 'variable': return `${Number(variableMap.get(id)?.isTrue ?? 0)}`;
            case 'req': return `${Number(checkGlobal(id, aMap) ?? 0)}`;
            default: return '0';
        }
    });
    try {
        return !!evalFormula(expression);
    } catch (err) {
        console.warn(err);
        return false;
    }
}

/** What the requirement names, true or false; undefined (never met) if it is not there or cannot be asked the other way round. */
function checkNamed(req: Requireds, aMap: ActiveMap): boolean | undefined {
    switch (req.type) {
        case 'id': return checkActivated(req.reqId, aMap);
        case 'gid': return checkGlobal(req.reqId, aMap);
        case 'word': {
            const word = wordMap.get(req.reqId);
            return word && req.orRequired.some(({ req: text }) => text !== undefined && word.replaceText === text);
        }
    }
}

export function checkReq(req: Requireds, aMap: ActiveMap = activatedMap): boolean {
    switch (req.type) {
        case 'id':
        case 'gid':
        case 'word': {
            const met = checkNamed(req, aMap);
            return met !== undefined && met === !!req.required;
        }
        case 'or': {
            const list = req.orRequireds ?? [];
            const met = list.filter((orReq) => checkReq(orReq, aMap)).length;
            return (req.required ? met : list.length - met) >= (req.orNum ?? 1);
        }
        case 'points':
        case 'pointCompare':
        case 'selFromGroups':
        case 'selFromRows':
        case 'selFromWhole':
        case 'choice': return !!req.required && compare(req, aMap);
        case 'custom': return !!req.required && checkExpression(req.reqId, aMap);
        default: return false;
    }
}

/** All of them; one with conditions of its own counts only while those are met. */
export function checkRequirements(requireds: Requireds[], actMap: ActiveMap = activatedMap): boolean {
    for (const req of requireds ?? []) {
        if ((req.requireds ?? []).every((when) => checkReq(when, actMap)) && !checkReq(req, actMap)) return false;
    }
    return true;
}
