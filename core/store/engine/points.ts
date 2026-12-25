import { playSet } from './play-state';
import { evalFormula, fillFormula, randomBetween } from './formula';
import { type Choice, type ActivatedMap, type Row, type ChoiceOptions, type PointType, type Score } from '../types';
import { FULL, ACTIVE } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { activatedMap, pointTypeMap, choiceMap, mdObjects, variableMap } from '../state/app.svelte';
import { checkRequirements } from './requirements';
import { covered, expDiscount } from './discount';
import { discounters, pay, rounded } from './recalculate';
import { type AnyChoice, isCounted } from './targets';
import { removeCount, addCount } from './activation';
import { selectedOneLess, selectedOneMore, deselectObject } from './select';

type Step = { value: number, calcVal: number };
interface Modifier { wanted: string; on: string; points: string; steps: string; by: string; apply: (value: number, by: number) => number }
// What a choice can do to a point type besides its scores, in this order. While it is selected, `on` is set and
// `steps[i]` keeps what the i-th point type was before (value) and the operand (calcVal).
const MODIFIERS: Modifier[] = [
    { wanted: 'multiplyPointtypeIsOn', on: 'multiplyPointtypeIsOnCheck', points: 'pointTypeToMultiply', steps: 'startingSumAtMultiply', by: 'multiplyWithThis', apply: (value, by) => value * by },
    { wanted: 'dividePointtypeIsOn', on: 'dividePointtypeIsOnCheck', points: 'pointTypeToDivide', steps: 'startingSumAtDivide', by: 'divideWithThis', apply: (value, by) => value / by },
    { wanted: 'setPointtypeIsOn', on: 'setPointtypeIsOnCheck', points: 'pointTypeToSet', steps: 'startingSumAtSet', by: 'setWithThis', apply: (_, by) => by },
];

function stepsOn(point: PointType, choice: Record<string, any>) {
    return MODIFIERS.flatMap(({ on, points, steps, apply }) => {
        const step: Step | undefined = choice[on] && choice[steps]?.[choice[points]?.indexOf(point.id)];
        return step ? [{ step, after: (value: number) => rounded(point, apply(value, step.calcVal)) }] : [];
    });
}

/** The point type without the modifiers of a selected choice: undoes them and all later ones, then does the later ones again. */
function sumWithout(point: PointType, choice: AnyChoice, keep: boolean) {
    const own = mdObjects.findIndex((c) => c.id === choice.id);
    if (own === -1) return point.startingSum;

    const later = mdObjects.slice(own + 1).flatMap((c) => stepsOn(point, c));
    let sum = point.startingSum;
    for (const { step, after } of [...stepsOn(point, choice), ...later].reverse()) sum += step.value - after(step.value);
    for (const { step, after } of later) {
        const value = sum;
        sum = after(value);
        if (keep) step.value = value;
    }
    return sum;
}

function modifiedPoints(choice: Record<string, any>) {
    const ids = new Set<string>(MODIFIERS.flatMap(({ on, points }) => choice[on] ? choice[points] ?? [] : []));
    return [...ids].flatMap((id) => pointTypeMap.get(id) ?? []);
}

export function deselectModifyPoint(localChoice: AnyChoice) {
    const points = modifiedPoints(localChoice);
    for (const point of points) point.startingSum = sumWithout(point, localChoice, true);
    forgetModifiers(localChoice);
    const own = mdObjects.findIndex((c) => c.id === localChoice.id);
    if (own !== -1) mdObjects.splice(own, 1);
}

export function forgetModifiers(choice: Record<string, any>) {
    for (const { on, steps } of MODIFIERS) {
        delete choice[on];
        delete choice[steps];
    }
}

export function selectModifyPoint(localChoice: AnyChoice) {
    const choice: Record<string, any> = localChoice;
    let isModified = false;
    for (const { wanted, on, points, steps, by, apply } of MODIFIERS) {
        if (!choice[wanted] || !choice[points] || typeof choice[by] === 'undefined') continue;

        const done: Step[] = [];
        choice[points].forEach((id: string, i: number) => {
            const point = pointTypeMap.get(id);
            if (!point) return;
            const calcVal = operand(choice, by, point);
            if (calcVal === undefined || (by === 'divideWithThis' && calcVal === 0)) return;

            done[i] = { value: point.startingSum, calcVal };
            point.startingSum = rounded(point, apply(point.startingSum, calcVal));
        });
        if (done.length === 0) continue;
        choice[on] = true;
        choice[steps] = done;
        isModified = true;
    }
    if (isModified) mdObjects.push(localChoice);
}

function operand(choice: Record<string, any>, by: string, point: PointType): number | undefined {
    if (by === 'setWithThis') return formula(point, () => evalFormula(fillFormula(choice[by]))) ?? 0;
    if (by === 'multiplyWithThis' && choice.multiplyPointtypeIsId && typeof choice[by] === 'string') return pointTypeMap.get(choice[by])?.startingSum;
    return typeof choice[by] === 'number' ? choice[by] : undefined;
}

function formula(point: PointType, value: () => number) {
    try {
        return rounded(point, value());
    } catch (e) {
        console.error(e);
        return undefined;
    }
}

export function checkPoints(localChoice: AnyChoice, isSel: boolean) {
    const scoreMap = new Map<string, number>();
    const acMap = new SvelteMap<string, ActivatedMap>([...activatedMap].map(([key, value]) => [key, {...value}]));
    const counted = isCounted(localChoice);
    const uses = localChoice.multipleUseVariable;
    const flips = !counted || uses === (isSel ? 0 : 1);

    if (flips) setVariables(localChoice, isSel, acMap);
    const entry = acMap.get(localChoice.id);
    if (!counted) {
        if (isSel) acMap.set(localChoice.id, { multiple: 0 });
        else acMap.delete(localChoice.id);
    } else if (entry) {
        entry.multiple += isSel ? 1 : -1;
        if (!isSel && entry.multiple === 0) acMap.delete(localChoice.id);
    } else if (isSel) {
        acMap.set(localChoice.id, { multiple: uses + 1 });
    }

    for (const score of localChoice.scores) {
        if (isSel && !checkRequirements(score.requireds, acMap)) continue;
        if (!isSel && !(counted && score.isActiveMul ? score.isActiveMul[uses - 1] : score.isActive)) continue;
        const point = pointTypeMap.get(score.id);
        if (!point) continue;

        if (isSel && (score.useExpression || score.isRandom)) {
            setScoreValue(point, score, counted, uses, scoreMap);
            expDiscount(point, score);
        }

        let scoreVal = score.discountIsOn && typeof score.discountScore !== 'undefined' && score.appliedDiscount ? score.discountScore : score.value;
        if (!isSel && counted && typeof score.discountScore !== 'undefined' && !score.appliedDiscount && score.discounts) {
            const coversAll = score.discounts.some((dc) => {
                const by = dc.state === FULL && choiceMap.get(dc.id)?.choice;
                return by && by.countPerSelection && by.appliedDisChoices && covered(by, localChoice) === uses;
            });
            if (coversAll) scoreVal = score.discountScore;
        }
        if (score.multiplyByTimes) scoreVal *= Math.abs(uses) + 1;
        if (!isSel && (!counted || uses > 0)) scoreVal = score.paid?.[counted ? uses - 1 : 0] ?? scoreVal;

        scoreMap.set(score.id, (scoreMap.get(score.id) ?? point.startingSum) + (isSel ? -scoreVal : scoreVal));
    }

    const isBelow = (point: PointType | undefined, value: number) => !!point?.belowZeroNotAllowed && value < 0;
    const isPositive = ![...scoreMap].some(([id, value]) => isBelow(pointTypeMap.get(id), value))
        && !modifiedPoints(localChoice).some((point) => isBelow(point, sumWithout(point, localChoice, false)));

    if (flips) setVariables(localChoice, !isSel, acMap);
    return isPositive;
}
/** Deselects the addons of a choice that is about to go; false = one of them stays, so the choice stays too. */
export async function checkAddons(localChoice: Choice, localRow: Row, options: ChoiceOptions) {
    for (const addon of localChoice.addons ?? []) {
        if (!addon.isSelectable || !addon.isActive) continue;
        if (addon.activateThisChoice?.split(',').includes(localChoice.id)) continue;
        if (addon.selectOnce || addon.forcedActivated) return false;

        const newOptions = {...options, isOverDlg: true, isOverImg: true};
        if (isCounted(addon)) {
            const uses = addon.multipleUseVariable;
            for (let i = 0; i < Math.abs(uses); i++) await (uses > 0 ? selectedOneLess : selectedOneMore)(addon, localRow, newOptions);
        } else {
            await deselectObject(addon, localRow, newOptions);
        }
        if (addon.isActive) return false;
    }
    return true;
}

/** Rolls a random score or counts a formula; `sums`: points as they are after the scores before this one. */
export function setScoreValue(point: PointType, score: Score, isMul: boolean = false, use: number = 0, sums?: Map<string, number>) {
    const { expMinValue, expMaxValue, expValue, minValue, maxValue } = score;
    let value: number | undefined;
    if (score.useExpression && score.isRandom && expMinValue && expMaxValue) {
        value = formula(point, () => randomBetween(expMinValue, expMaxValue, sums));
    } else if (score.isRandom && typeof maxValue !== 'undefined' && typeof minValue !== 'undefined') {
        score.value = rounded(point, Math.floor(Math.random() * (maxValue - minValue + 1)) + minValue);
        score.setValue = true;
        return;
    } else if (score.useExpression && !score.isRandom && expValue) {
        value = formula(point, () => evalFormula(fillFormula(expValue, sums)));
    }
    if (value === undefined) return;

    score.value = value;
    score.setValue = true;
    if (!isMul) return;
    if (!score.mulValue) score.mulValue = [];
    score.mulValue.splice(use, 1, value);
}

interface Use { isMultiple: boolean; isPos: boolean; selNum: number }

/** Gives back the points of a choice, or of its use `selNum`; tmpScores gets what has changed. */
export async function deselectCalculateScore(localChoice: AnyChoice, tmpScores: Map<string, number>, { isMultiple, isPos, selNum }: Use) {
    const counters = new Set<AnyChoice>();
    const key = isPos ? 'isActiveMul' : 'isActiveMulMinus';
    for (const score of localChoice.scores) {
        if (isMultiple && !score[key]) score[key] = []; // read back below: the stored array is a proxy
        const uses = isMultiple ? score[key]! : [];
        const isActive = !isMultiple ? !!score.isActive : isPos ? !!uses[selNum] : !uses[selNum];
        const point = pointTypeMap.get(score.id);

        if (!isActive) {
            delete score.setValue;
        } else if (point) {
            let val = score.value;
            if (typeof score.discountScore !== 'undefined' && score.discounts) {
                if (score.appliedDiscount) val = score.discountScore;
                else if (score.isChangeDiscount && typeof score.tmpDisScore !== 'undefined') val = score.discountScore + score.tmpDisScore;

                for (const dc of score.discounts) {
                    if (dc.state !== ACTIVE && !(dc.state === FULL && isCounted(localChoice))) continue;
                    const by = choiceMap.get(dc.id)?.choice;
                    if (!by?.useDiscountCount || typeof by.discountCount === 'undefined' || !by.appliedDisChoices) continue;

                    const isLast = localChoice.isSelectableMultiple && by.countPerSelection && selNum + 1 === covered(by, localChoice);
                    if (isLast) {
                        score.appliedDiscount = true;
                        val = score.discountScore;
                    }
                    if (!isMultiple || selNum === 0 || isLast) counters.add(by);
                }
            } else if (isMultiple && score.useExpression && score.mulValue?.[selNum + 1]) {
                val = score.mulValue[selNum];
            }

            val = rounded(point, val);
            if (isMultiple && score.multiplyByTimes) val *= selNum + 1;
            if (isPos || !isMultiple) val = score.paid?.[isMultiple ? selNum : 0] ?? val;
            point.startingSum += val;
            tmpScores.set(score.id, (tmpScores.get(score.id) ?? 0) - val);

            if (!isMultiple) {
                delete score.isActive;
                delete score.setValue;
                delete score.paid;
            } else if (isPos) {
                uses.splice(selNum, 1);
                score.paid?.splice(selNum, 1);
                score.mulValue?.splice(selNum, 1);
                if (selNum === 0) delete score.setValue;
            } else {
                uses[selNum] = true;
            }
        }
        delete score.isChangeDiscount;
        delete score.tmpDisScore;
    }
    for (const by of counters) await removeCount(localChoice, by);
}

/** The cards that go together with this one may have opened a price of it once more while it was going: that comes back, too (known-issues #47). */
export async function giveBackLate(localChoice: AnyChoice, tmpScores: Map<string, number>, use?: number) {
    for (const score of localChoice.scores) {
        const point = pointTypeMap.get(score.id);
        if (!point || !(use === undefined ? score.isActive : score.isActiveMul?.[use])) continue;

        const val = score.paid?.[use ?? 0] ?? 0;
        point.startingSum += val;
        tmpScores.set(score.id, (tmpScores.get(score.id) ?? 0) - val);
        if (use === undefined) {
            delete score.isActive;
            delete score.paid;
        } else {
            score.isActiveMul!.splice(use, 1);
            score.paid?.splice(use, 1);
        }
        if (use) continue;
        delete score.setValue;
        for (const by of discounters(score)) await removeCount(localChoice, by);
    }
}

/** Takes the points of a choice, or of its use `selNum`; tmpScores gets what has changed. */
export async function selectCalculateScore(localChoice: AnyChoice, tmpScores: Map<string, number>, { isMultiple, isPos, selNum }: Use) {
    const counters = new Set<AnyChoice>();
    const key = isPos ? 'isActiveMul' : 'isActiveMulMinus';
    for (const score of localChoice.scores) {
        if (isMultiple && !score[key]) score[key] = []; // read back below: the stored array is a proxy
        const uses = isMultiple ? score[key]! : [];
        // Below zero the mark means the opposite: the use has given its points, and coming back takes them again.
        const isDone = !isMultiple ? score.isActive : isPos ? uses[selNum] : !uses[selNum];
        if (isDone || (isPos || !isMultiple) && !checkRequirements(score.requireds)) continue;
        const point = pointTypeMap.get(score.id);
        if (!point) continue;

        if ((score.useExpression || score.isRandom) && score.setValue) expDiscount(point, score);

        let val = score.value;
        if (score.discountIsOn && score.appliedDiscount && typeof score.discountScore !== 'undefined' && score.discounts) {
            val = score.discountScore;
            for (const by of discounters(score)) if (by.useDiscountCount && typeof by.discountCount !== 'undefined') counters.add(by);
        }
        val = rounded(point, val);
        if (isMultiple) {
            if (score.multiplyByTimes) val *= selNum + 1;
            if (isPos) {
                uses[selNum] = true;
                pay(score, val, selNum);
            } else {
                uses.splice(selNum, 1);
            }
        } else {
            score.isActive = true;
            pay(score, val);
        }
        point.startingSum -= val;
        tmpScores.set(score.id, (tmpScores.get(score.id) ?? 0) + val);
    }
    for (const by of counters) await addCount(localChoice, by);
}

export function setVariables(localChoice: AnyChoice, isSelect: boolean, aMap: SvelteMap<string, ActivatedMap> = activatedMap) {
    if (!localChoice.isChangeVariables) return;
    for (const id of localChoice.changedVariables ?? []) {
        const variable = variableMap.get(id);
        if (!variable) continue;

        if (localChoice.changeType === '1') playSet('variables', variable, 'isTrue', isSelect);
        else if (localChoice.changeType === '2') playSet('variables', variable, 'isTrue', !isSelect);
        else if (localChoice.changeType === '3') playSet('variables', variable, 'isTrue', !variable.isTrue);

        if (variable.isTrue) aMap.set(variable.id, {multiple: 0, isVariable: true});
        else aMap.delete(variable.id);
    }
}
