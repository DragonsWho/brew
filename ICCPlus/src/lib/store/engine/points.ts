import { type Choice, type SelectableAddon, type ActivatedMap, type Row, type ChoiceOptions, type PointType, type Score } from '../types';
import { evaluate } from '@antv/expr';
import { FULL, ACTIVE } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { activatedMap, pointTypeMap, choiceMap, mdObjects, variableMap } from '../state/app.svelte';
import { checkRequirements } from './requirements';
import { expDiscount } from './discount';
import { removeCount, addCount } from './activation';
import { selectedOneLess, selectedOneMore, deselectObject } from './select';

export function checkPoints(localChoice: Choice | SelectableAddon, isSel: boolean) {
    let isPositive = true;
    const scoreMap = new Map<string, number>();
    const acMap = new SvelteMap<string, ActivatedMap>([...activatedMap].map(([key, value]) => [key, {...value}]));
    const tChoice = acMap.get(localChoice.id);
    const mulNum = isSel ? localChoice.multipleUseVariable : localChoice.multipleUseVariable - 1;

    if (isSel) {
        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
            if (localChoice.multipleUseVariable === 0) setVariables(localChoice, true, acMap);
            if (typeof tChoice !== 'undefined') {
                tChoice.multiple += 1;
            } else {
                acMap.set(localChoice.id, { multiple: localChoice.multipleUseVariable + 1 });
            }
        } else {
            setVariables(localChoice, true, acMap);
            acMap.set(localChoice.id, { multiple: 0 });
        }
    } else {
        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
            if (localChoice.multipleUseVariable === 1) setVariables(localChoice, false, acMap);
            if (typeof tChoice !== 'undefined') {
                tChoice.multiple -= 1;
                if (tChoice.multiple === 0) {
                    acMap.delete(localChoice.id);
                }
            }
        } else {
            setVariables(localChoice, false, acMap);
            if (typeof tChoice !== 'undefined') {
                acMap.delete(localChoice.id);
            }
        }
    }

    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        if (isSel && !checkRequirements(score.requireds, acMap)) continue;

        const isActive = localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable && score.isActiveMul ? score.isActiveMul[mulNum] : score.isActive;
        if (!isSel && !isActive) continue;

        const point = pointTypeMap.get(score.id);
        if (typeof point === 'undefined') continue;

        if (isSel) {
            if (score.useExpression) {
                if (score.isRandom && score.expMinValue && score.expMaxValue) {
                    try {
                        const minReplaced = score.expMinValue.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                            const vScore = scoreMap.get(vStr);
                            if (typeof vScore !== 'undefined') {
                                return `${vScore}`;
                            } else {
                                const vPoint = pointTypeMap.get(vStr);
                                if (typeof vPoint !== 'undefined') {
                                    return `${vPoint.startingSum}`;
                                }
                            }
                            throw new Error(`Undefined variable: "${vStr}"`);
                        });
                        const maxReplaced = score.expMaxValue.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                            const vScore = scoreMap.get(vStr);
                            if (typeof vScore !== 'undefined') {
                                return `${vScore}`;
                            } else {
                                const vPoint = pointTypeMap.get(vStr);
                                if (typeof vPoint !== 'undefined') {
                                    return `${vPoint.startingSum}`;
                                }
                            }
                            throw new Error(`Undefined variable: "${vStr}"`);
                        });
                        const minValue = evaluate(minReplaced);
                        const maxValue = evaluate(maxReplaced);
                        score.value = Math.floor(Math.random() * (maxValue - minValue + 1)) + minValue;
                        score.value = point.allowFloat ? score.value : Math.floor(score.value);
                        score.setValue = true;
                        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                            if (typeof score.mulValue === 'undefined') score.mulValue = [];
                            score.mulValue.splice(localChoice.multipleUseVariable, 1, score.value);
                        }
                    } catch (e) {
                        console.error(e);
                    }
                } else if (score.expValue) {
                    try {
                        const replaced = score.expValue.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                            const vScore = scoreMap.get(vStr);
                            if (typeof vScore !== 'undefined') {
                                return `${vScore}`;
                            } else {
                                const vPoint = pointTypeMap.get(vStr);
                                if (typeof vPoint !== 'undefined') {
                                    return `${vPoint.startingSum}`;
                                }
                            }
                            throw new Error(`Undefined variable: "${vStr}"`);
                        });
                        score.value = evaluate(replaced);
                        score.value = point.allowFloat ? score.value : Math.floor(score.value);
                        score.setValue = true;
                        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                            if (typeof score.mulValue === 'undefined') score.mulValue = [];
                            score.mulValue.splice(localChoice.multipleUseVariable, 1, score.value);
                        }
                    } catch (e) {
                        console.error(e);
                    }
                }
            } else if (score.isRandom) {
                setScoreValue(point, score, localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable, localChoice.multipleUseVariable);
            }
        }

        let scoreVal = score.discountIsOn && typeof score.discountScore !== 'undefined' && score.appliedDiscount ? score.discountScore : score.value;
        if (!isSel && typeof score.discountScore !== 'undefined' && !score.appliedDiscount && localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable && typeof score.discounts !== 'undefined') {
            for (let j = 0; j < score.discounts.length; j++) {
                const dc = score.discounts[j];
                if (dc.state !== FULL) continue;

                const dMap = choiceMap.get(dc.id);
                if (typeof dMap === 'undefined') continue;

                const dChoice = dMap.choice;
                if (!dChoice.countPerSelection || typeof dChoice.appliedDisChoices === 'undefined') continue;

                if (dChoice.appliedDisChoices.filter(id => id === localChoice.id).length === localChoice.multipleUseVariable) {
                    scoreVal = score.discountScore;
                    break;
                }
            }
        }

        if (score.multiplyByTimes) {
            scoreVal = scoreVal * (Math.abs(localChoice.multipleUseVariable) + 1);
        }

        const data = scoreMap.get(score.id);

        if (typeof data !== 'undefined') {
            const val = isSel ? data - scoreVal : data + scoreVal;
            scoreMap.set(score.id, val);
        } else {
            const val = isSel ? point.startingSum - scoreVal : point.startingSum + scoreVal;
            scoreMap.set(score.id, val);
        }
    }

    for (const [id, val] of scoreMap) {
        const point = pointTypeMap.get(id);

        if (typeof point !== 'undefined') {
            if (point.belowZeroNotAllowed && val < 0) {
                isPositive = false;
                break;
            }
        }
    }

    if (localChoice.multiplyPointtypeIsOnCheck && typeof localChoice.pointTypeToMultiply !== 'undefined') {
        let idx = 0;
        for (let i = 0; i < localChoice.pointTypeToMultiply.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToMultiply[i]);

            if (typeof point !== 'undefined' && point.belowZeroNotAllowed) {
                let pointVal = point.startingSum;
                for (let j = mdObjects.length - 1; j >= 0; j--) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        let val = mdChoice.startingSumAtMultiply[i].value * mdChoice.startingSumAtMultiply[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        pointVal -= val;
                        pointVal += mdChoice.startingSumAtMultiply[i].value;
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        let val = mdChoice.startingSumAtDivide[i].value / mdChoice.startingSumAtDivide[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        pointVal -= val;
                        pointVal += mdChoice.startingSumAtDivide[i].value;
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        pointVal = mdChoice.startingSumAtSet[i].value;
                    }
                    if (mdChoice.id === localChoice.id) {
                        idx = j;
                        break;
                    }
                }
                for (let j = idx + 1;  j < mdObjects.length; j++) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        pointVal *= mdChoice.startingSumAtMultiply[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    } 
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        pointVal /= mdChoice.startingSumAtDivide[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        pointVal = mdChoice.startingSumAtSet[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                }

                isPositive = isPositive && pointVal >= 0;
            }
        }
    }

    if (localChoice.dividePointtypeIsOnCheck && typeof localChoice.pointTypeToDivide !== 'undefined') {
        let idx = 0;
        for (let i = 0; i < localChoice.pointTypeToDivide.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToDivide[i]);

            if (typeof point !== 'undefined' && point.belowZeroNotAllowed) {
                let pointVal = point.startingSum;
                for (let j = mdObjects.length - 1; j >= 0; j--) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        let val = mdChoice.startingSumAtMultiply[i].value * mdChoice.startingSumAtMultiply[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        pointVal -= val;
                        pointVal += mdChoice.startingSumAtMultiply[i].value;
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        let val = mdChoice.startingSumAtDivide[i].value / mdChoice.startingSumAtDivide[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        pointVal -= val;
                        pointVal += mdChoice.startingSumAtDivide[i].value;
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        pointVal = mdChoice.startingSumAtSet[i].value;
                    }
                    if (mdChoice.id === localChoice.id) {
                        idx = j;
                        break;
                    }
                }
                for (let j = idx + 1;  j < mdObjects.length; j++) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        pointVal *= mdChoice.startingSumAtMultiply[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        pointVal /= mdChoice.startingSumAtDivide[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        pointVal = mdChoice.startingSumAtSet[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                }

                isPositive = isPositive && pointVal >= 0;
            }
        }
    }

    if (localChoice.setPointtypeIsOnCheck && typeof localChoice.pointTypeToSet !== 'undefined') {
        let idx = 0;
        for (let i = 0; i < localChoice.pointTypeToSet.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToSet[i]);

            if (typeof point !== 'undefined' && point.belowZeroNotAllowed) {
                let pointVal = point.startingSum;
                for (let j = mdObjects.length - 1; j >= 0; j--) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        let val = mdChoice.startingSumAtMultiply[i].value * mdChoice.startingSumAtMultiply[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        pointVal -= val;
                        pointVal += mdChoice.startingSumAtMultiply[i].value;
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        let val = mdChoice.startingSumAtDivide[i].value / mdChoice.startingSumAtDivide[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        pointVal -= val;
                        pointVal += mdChoice.startingSumAtDivide[i].value;
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        pointVal = mdChoice.startingSumAtSet[i].value;
                    }
                    if (mdChoice.id === localChoice.id) {
                        idx = j;
                        break;
                    }
                }
                for (let j = idx + 1;  j < mdObjects.length; j++) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        pointVal *= mdChoice.startingSumAtMultiply[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        pointVal /= mdChoice.startingSumAtDivide[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        pointVal = mdChoice.startingSumAtSet[i].calcVal;
                        pointVal = point.allowFloat ? pointVal : Math.floor(pointVal);
                    }
                }

                isPositive = isPositive && pointVal >= 0;
            }
        }
    }

    if (isSel) {
        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
            if (localChoice.multipleUseVariable === 0) setVariables(localChoice, false, acMap);
        } else {
            setVariables(localChoice, false, acMap);
        }
    } else {
        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
            if (localChoice.multipleUseVariable === 1) setVariables(localChoice, true, acMap);
        } else {
            setVariables(localChoice, true, acMap);
        }
    }

    return isPositive;
}
export async function checkAddons(localChoice: Choice, localRow: Row, options: ChoiceOptions) {
    if (!localChoice.addons || localChoice.addons.length === 0) return true;

    for (let i = 0; i < localChoice.addons.length; i++) {
        const addon = localChoice.addons[i];
        if (!addon.isSelectable) continue;
        if (!addon.isActive) continue;
        if (addon.activateThisChoice && addon.activateThisChoice.split(',').indexOf(localChoice.id) !== -1) continue;
        if (addon.selectOnce) return false;
        if (addon.forcedActivated) return false;

        const newOptions = {...options};
        newOptions.isOverDlg = true;
        newOptions.isOverImg = true;
        if (addon.isSelectableMultiple && addon.isMultipleUseVariable) {
            const pNum = addon.multipleUseVariable;
            for (let i = 0; i < Math.abs(pNum); i++) {
                if (pNum > 0) {
                    await selectedOneLess(addon, localRow, newOptions);
                } else {
                    await selectedOneMore(addon, localRow, newOptions);
                }
            }
        } else {
            await deselectObject(addon, localRow, newOptions);
        }

        if (addon.isActive) return false;
    }
    return true;
}
export function setScoreValue(point: PointType, score: Score, isMul: boolean = false, mulNum: number = 0) {
    if (score.isRandom) {
        if (score.useExpression && score.expMinValue && score.expMaxValue) {
            try {
                const minReplaced = score.expMinValue.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                    const vPoint = pointTypeMap.get(vStr);
                    if (typeof vPoint !== 'undefined') {
                        return `${vPoint.startingSum}`;
                    }
                    throw new Error(`Undefined variable: "${vStr}"`);
                });
                const maxReplaced = score.expMaxValue.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                    const vPoint = pointTypeMap.get(vStr);
                    if (typeof vPoint !== 'undefined') {
                        return `${vPoint.startingSum}`;
                    }
                    throw new Error(`Undefined variable: "${vStr}"`);
                });
                const minValue = evaluate(minReplaced);
                const maxValue = evaluate(maxReplaced);
                score.value = Math.floor(Math.random() * (maxValue - minValue + 1)) + minValue;
                score.value = point.allowFloat ? score.value : Math.floor(score.value);
                score.setValue = true;
                if (isMul) {
                    if (typeof score.mulValue === 'undefined') score.mulValue = [];
                    score.mulValue.splice(mulNum, 1, score.value);
                }
            } catch (e) {
                console.error(e);
            }
        } else if (typeof score.maxValue !== 'undefined' && typeof score.minValue !== 'undefined') {
            score.value = Math.floor(Math.random() * (score.maxValue - score.minValue + 1)) + score.minValue;
            score.value = point.allowFloat ? score.value : Math.floor(score.value);
            score.setValue = true;
        }
    } else if (score.useExpression && score.expValue) {
        try {
            const replaced = score.expValue.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                const vPoint = pointTypeMap.get(vStr);
                if (typeof vPoint !== 'undefined') {
                    return `${vPoint.startingSum}`;
                }
                throw new Error(`Undefined variable: "${vStr}"`);
            });
            score.value = evaluate(replaced);
            score.value = point.allowFloat ? score.value : Math.floor(score.value);
            score.setValue = true;
            if (isMul) {
                if (typeof score.mulValue === 'undefined') score.mulValue = [];
                score.mulValue.splice(mulNum, 1, score.value);
            }
        } catch (e) {
            console.error(e);
        }
    }
}
export async function deselectCalculateScore(localChoice: Choice | SelectableAddon, tmpScores: SvelteMap<string, number>, options: {isMultiple: boolean, isPos: boolean, selNum: number}) {
    const countSet = new Set<Choice | SelectableAddon>();
    const key = options.isPos ? 'isActiveMul' : 'isActiveMulMinus';
    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        let isActive = false;
        if (options.isMultiple) {
            if (typeof score[key] === 'undefined') score[key] = [];
            isActive = options.isPos ? !!score[key][options.selNum] : !score[key][options.selNum];
        } else {
            isActive = !!score.isActive;
        }
        if (isActive) {
            const point = pointTypeMap.get(score.id);
            if (typeof point !== 'undefined') {
                let val = score.value;
                if (typeof score.discountScore !== 'undefined' && typeof score.discounts !== 'undefined') {
                    if (score.appliedDiscount) {
                        val = score.discountScore;
                    } else if (score.isChangeDiscount && typeof score.tmpDisScore !== 'undefined') {
                        val = score.discountScore + score.tmpDisScore;
                    }
                    for (let j = 0; j < score.discounts.length; j++) {
                        const dc = score.discounts[j];

                        if (dc.state === ACTIVE || (dc.state === FULL && localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable)) {
                            const cMap = choiceMap.get(dc.id);

                            if (typeof cMap !== 'undefined') {
                                const dChoice = cMap.choice;

                                if (dChoice.useDiscountCount && typeof dChoice.discountCount !== 'undefined' && typeof dChoice.appliedDisChoices !== 'undefined') {
                                    const inCount = localChoice.isSelectableMultiple && dChoice.countPerSelection && options.selNum + 1 === dChoice.appliedDisChoices.filter(id => id === localChoice.id).length;

                                    if (inCount) {
                                        score.appliedDiscount = true;
                                        val = score.discountScore;
                                    }

                                    if (!options.isMultiple || options.selNum === 0 || inCount) countSet.add(dChoice);
                                }
                            }
                        }
                    }
                } else if (options.isMultiple && score.useExpression && score.mulValue && score.mulValue[options.selNum + 1]) {
                    val = score.mulValue[options.selNum];
                }
                val = point.allowFloat ? val : Math.floor(val);
                if (options.isMultiple && score.multiplyByTimes) {
                    val = val * (options.selNum + 1);
                }
                point.startingSum += val;
                let tmpScore = tmpScores.get(score.id);
                if (typeof tmpScore !== 'undefined') {
                    tmpScores.set(score.id, -val + tmpScore);
                } else {
                    tmpScores.set(score.id, -val);
                }
                if (options.isMultiple) {
                    if (options.isPos) {
                        if (score[key]) score[key].splice(options.selNum, 1);
                        if (score.mulValue) score.mulValue.splice(options.selNum, 1);
                        if (options.selNum === 0) delete score.setValue;
                    } else if (score[key]) {
                        score[key][options.selNum] = true;
                    }
                } else {
                    delete score.isActive;
                    delete score.setValue;
                }
            }
        } else {
            delete score.setValue;
        }

        delete score.isChangeDiscount;
        delete score.tmpDisScore;
    }

    if (countSet.size > 0) {
        const arr = Array.from(countSet);

        for (let i = 0; i < arr.length; i++) {
            const dChoice = arr[i];

            await removeCount(localChoice, dChoice);
        }
    }
}
export async function selectCalculateScore(localChoice: Choice | SelectableAddon, tmpScores: SvelteMap<string, number>, options: {isMultiple: boolean, isPos: boolean, selNum: number}) {
    const countSet = new Set<Choice | SelectableAddon>();
    const key = options.isPos ? 'isActiveMul' : 'isActiveMulMinus';
    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        let isInactive = false;
        if (options.isMultiple) {
            if (typeof score[key] === 'undefined') score[key] = [];
            isInactive = !score[key][options.selNum];
        } else {
            isInactive = !score.isActive;
        }

        if (checkRequirements(score.requireds) && isInactive) {
            const point = pointTypeMap.get(score.id);
            if (typeof point !== 'undefined') {
                let val = score.value;
                if (score.useExpression && score.setValue) {
                    expDiscount(point, score);
                }

                if (score.discountIsOn && score.appliedDiscount && typeof score.discountScore !== 'undefined' && typeof score.discounts !== 'undefined') {
                    val = score.discountScore;
                    for (let j = 0; j < score.discounts.length; j++) {
                        const dc = score.discounts[j];

                        if (dc.state === ACTIVE) {
                            const cMap = choiceMap.get(dc.id);

                            if (typeof cMap !== 'undefined') {
                                const dChoice = cMap.choice;

                                if (dChoice.useDiscountCount && typeof dChoice.discountCount !== 'undefined') {
                                    countSet.add(dChoice);
                                }
                            }
                        }
                    }
                }
                val = point.allowFloat ? val : Math.floor(val);
                if (options.isMultiple && score[key]) {
                    if (score.multiplyByTimes) {
                        val = val * (options.selNum + 1);
                    }
                    if (options.isPos) {
                        score[key][options.selNum] = true;
                    } else {
                        score[key].splice(options.selNum, 1);
                    }
                } else {
                    score.isActive = true;
                }
                point.startingSum -= val;
                const tmpScore = tmpScores.get(score.id);
                if (typeof tmpScore !== 'undefined') {
                    tmpScores.set(score.id, val + tmpScore);
                } else {
                    tmpScores.set(score.id, val);
                }
            }
        }
    }

    if (countSet.size > 0) {
        const arr = Array.from(countSet);

        for (let i = 0; i < arr.length; i++) {
            const dChoice = arr[i];

            await addCount(localChoice, dChoice);
        }
    }
}
export function deselectModifyPoint(localChoice: Choice | SelectableAddon) {
    if (localChoice.multiplyPointtypeIsOnCheck && typeof localChoice.pointTypeToMultiply !== 'undefined') {
        let idx = 0;
        for (let i = 0; i < localChoice.pointTypeToMultiply.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToMultiply[i]);

            if (typeof point !== 'undefined') {
                for (let j = mdObjects.length - 1; j >= 0; j--) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        let val = mdChoice.startingSumAtMultiply[i].value * mdChoice.startingSumAtMultiply[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        point.startingSum -= val;
                        point.startingSum += mdChoice.startingSumAtMultiply[i].value;
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        let val = mdChoice.startingSumAtDivide[i].value / mdChoice.startingSumAtDivide[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        point.startingSum -= val;
                        point.startingSum += mdChoice.startingSumAtDivide[i].value;
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        point.startingSum = mdChoice.startingSumAtSet[i].value;
                    }
                    if (mdChoice.id === localChoice.id) {
                        idx = j;
                        break;
                    }
                }
                for (let j = idx + 1;  j < mdObjects.length; j++) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        mdChoice.startingSumAtMultiply[i].value = point.startingSum;
                        point.startingSum *= mdChoice.startingSumAtMultiply[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    } 
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        mdChoice.startingSumAtDivide[i].value = point.startingSum;
                        point.startingSum /= mdChoice.startingSumAtDivide[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        mdChoice.startingSumAtSet[i].value = point.startingSum;
                        point.startingSum = mdChoice.startingSumAtSet[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                }
            }
        }

        delete localChoice.multiplyPointtypeIsOnCheck;
        delete localChoice.startingSumAtMultiply;
        if (!localChoice.dividePointtypeIsOnCheck && !localChoice.setPointtypeIsOnCheck) mdObjects.splice(idx, 1);
    }

    if (localChoice.dividePointtypeIsOnCheck && typeof localChoice.pointTypeToDivide !== 'undefined') {
        let idx = 0;
        for (let i = 0; i < localChoice.pointTypeToDivide.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToDivide[i]);

            if (typeof point !== 'undefined') {
                for (let j = mdObjects.length - 1; j >= 0; j--) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        let val = mdChoice.startingSumAtMultiply[i].value * mdChoice.startingSumAtMultiply[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        point.startingSum -= val;
                        point.startingSum += mdChoice.startingSumAtMultiply[i].value;
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        let val = mdChoice.startingSumAtDivide[i].value / mdChoice.startingSumAtDivide[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        point.startingSum -= val;
                        point.startingSum += mdChoice.startingSumAtDivide[i].value;
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        point.startingSum = mdChoice.startingSumAtSet[i].value;
                    }
                    if (mdChoice.id === localChoice.id) {
                        idx = j;
                        break;
                    }
                }
                for (let j = idx + 1;  j < mdObjects.length; j++) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        mdChoice.startingSumAtMultiply[i].value = point.startingSum;
                        point.startingSum *= mdChoice.startingSumAtMultiply[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        mdChoice.startingSumAtDivide[i].value = point.startingSum;
                        point.startingSum /= mdChoice.startingSumAtDivide[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        mdChoice.startingSumAtSet[i].value = point.startingSum;
                        point.startingSum = mdChoice.startingSumAtSet[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                }
            }
        }

        delete localChoice.dividePointtypeIsOnCheck;
        delete localChoice.startingSumAtDivide;
        if (!localChoice.setPointtypeIsOnCheck) mdObjects.splice(idx, 1);
    }

    if (localChoice.setPointtypeIsOnCheck && typeof localChoice.pointTypeToSet !== 'undefined') {
        let idx = 0;
        for (let i = 0; i < localChoice.pointTypeToSet.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToSet[i]);

            if (typeof point !== 'undefined') {
                for (let j = mdObjects.length - 1; j >= 0; j--) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        let val = mdChoice.startingSumAtMultiply[i].value * mdChoice.startingSumAtMultiply[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        point.startingSum -= val;
                        point.startingSum += mdChoice.startingSumAtMultiply[i].value;
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        let val = mdChoice.startingSumAtDivide[i].value / mdChoice.startingSumAtDivide[i].calcVal;
                        val = point.allowFloat ? val : Math.floor(val);
                        point.startingSum -= val;
                        point.startingSum += mdChoice.startingSumAtDivide[i].value;
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        point.startingSum = mdChoice.startingSumAtSet[i].value;
                    }
                    if (mdChoice.id === localChoice.id) {
                        idx = j;
                        break;
                    }
                }
                for (let j = idx + 1;  j < mdObjects.length; j++) {
                    let mdChoice = mdObjects[j];

                    if (mdChoice.multiplyPointtypeIsOnCheck && typeof mdChoice.startingSumAtMultiply !== 'undefined') {
                        mdChoice.startingSumAtMultiply[i].value = point.startingSum;
                        point.startingSum *= mdChoice.startingSumAtMultiply[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                    if (mdChoice.dividePointtypeIsOnCheck && typeof mdChoice.startingSumAtDivide !== 'undefined') {
                        mdChoice.startingSumAtDivide[i].value = point.startingSum;
                        point.startingSum /= mdChoice.startingSumAtDivide[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                    if (mdChoice.setPointtypeIsOnCheck && typeof mdChoice.startingSumAtSet !== 'undefined') {
                        mdChoice.startingSumAtSet[i].value = point.startingSum;
                        point.startingSum = mdChoice.startingSumAtSet[i].calcVal;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    }
                }
            }
        }

        delete localChoice.setPointtypeIsOnCheck;
        delete localChoice.startingSumAtSet;
        mdObjects.splice(idx, 1);
    }
}
export function selectModifyPoint(localChoice: Choice | SelectableAddon) {
    if (localChoice.multiplyPointtypeIsOn && typeof localChoice.pointTypeToMultiply !== 'undefined' && typeof localChoice.multiplyWithThis !== 'undefined') {
        let count = 0;
        localChoice.multiplyPointtypeIsOnCheck = true;
        if (typeof localChoice.startingSumAtMultiply !== 'object') localChoice.startingSumAtMultiply = [];
        for (let i = 0; i < localChoice.pointTypeToMultiply.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToMultiply[i]);

            if (typeof point !== 'undefined') {
                if (localChoice.multiplyPointtypeIsId && typeof localChoice.multiplyWithThis === 'string') {
                    let calcPoint = pointTypeMap.get(localChoice.multiplyWithThis);

                    if (typeof calcPoint !== 'undefined') {
                        localChoice.startingSumAtMultiply[i] = {value: point.startingSum, calcVal: calcPoint.startingSum};
                        point.startingSum *= calcPoint.startingSum;
                        point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                    } else {
                        count++;
                    }
                } else if (typeof localChoice.multiplyWithThis === 'number') {
                    localChoice.startingSumAtMultiply[i] = {value: point.startingSum, calcVal: localChoice.multiplyWithThis};
                    point.startingSum *= localChoice.multiplyWithThis;
                    point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                }
            } else {
                count++;
            }
        }
        if (count === localChoice.pointTypeToMultiply.length) delete localChoice.multiplyPointtypeIsOnCheck;
        if (localChoice.multiplyPointtypeIsOnCheck) mdObjects.push(localChoice);
    }

    if (localChoice.dividePointtypeIsOn && typeof localChoice.pointTypeToDivide !== 'undefined' && typeof localChoice.divideWithThis !== 'undefined') {
        let count = 0;
        localChoice.dividePointtypeIsOnCheck = true;
        if (typeof localChoice.startingSumAtDivide !== 'object') localChoice.startingSumAtDivide = [];
        for (let i = 0; i < localChoice.pointTypeToDivide.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToDivide[i]);

            if (typeof point !== 'undefined') {
                if (localChoice.dividedWithThis === 0) {
                    count++;
                } else {
                    localChoice.startingSumAtDivide[i] = {value: point.startingSum, calcVal: localChoice.divideWithThis};
                    point.startingSum /= localChoice.divideWithThis;
                    point.startingSum = point.allowFloat ? point.startingSum : Math.floor(point.startingSum);
                }
            } else {
                count++;
            }
        }
        if (count === localChoice.pointTypeToDivide.length) delete localChoice.dividePointtypeIsOnCheck;
        if (!localChoice.multiplyPointtypeIsOnCheck && localChoice.dividePointtypeIsOnCheck) mdObjects.push(localChoice);
    }

    if (localChoice.setPointtypeIsOn && typeof localChoice.pointTypeToSet !== 'undefined' && typeof localChoice.setWithThis !== 'undefined') {
        let count = 0;
        localChoice.setPointtypeIsOnCheck = true;
        if (typeof localChoice.startingSumAtSet !== 'object') localChoice.startingSumAtSet = [];
        for (let i = 0; i < localChoice.pointTypeToSet.length; i++) {
            let point = pointTypeMap.get(localChoice.pointTypeToSet[i]);

            if (typeof point !== 'undefined') {
                let val = 0;
                try {
                    const replaced = localChoice.setWithThis.replace(/\{([^{}]+)\}/g, (_, vStr) => {
                        const vPoint = pointTypeMap.get(vStr);
                        if (typeof vPoint !== 'undefined') {
                            return `${vPoint.startingSum}`;
                        }
                        throw new Error(`Undefined variable: "${vStr}"`);
                    });
                    val = evaluate(replaced);
                    val = point.allowFloat ? val : Math.floor(val);
                } catch (e) {
                    console.error(e);
                }
                localChoice.startingSumAtSet[i] = {value: point.startingSum, calcVal: val};
                point.startingSum = val;
            } else {
                count++;
            }
        }
        if (count === localChoice.pointTypeToSet.length) delete localChoice.setPointtypeIsOnCheck;
        if (!localChoice.multiplyPointtypeIsOnCheck && !localChoice.dividePointtypeIsOnCheck && localChoice.setPointtypeIsOnCheck) mdObjects.push(localChoice);
    }
}
export function setVariables(localChoice: Choice | SelectableAddon, isSelect: boolean, aMap: SvelteMap<string, ActivatedMap> = activatedMap) {
    if (localChoice.isChangeVariables && typeof localChoice.changedVariables !== 'undefined') {
        for (let i = 0; i < localChoice.changedVariables.length; i++) {
            const variable = variableMap.get(localChoice.changedVariables[i]);
            if (typeof variable !== 'undefined') {
                if (localChoice.changeType === '1') {
                    variable.isTrue = isSelect;
                } else if (localChoice.changeType === '2') {
                    variable.isTrue = !isSelect;
                } else if (localChoice.changeType === '3') {
                    variable.isTrue = !variable.isTrue;
                }

                if (variable.isTrue) {
                    aMap.set(variable.id, {multiple: 0, isVariable: true});
                } else {
                    aMap.delete(variable.id);
                }
            }
        }
    }
}
