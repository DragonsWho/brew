import { type Score, type Choice, type SelectableAddon, type Discount, type PointType } from '../types';
import { DISABLED, FULL, ACTIVE, INACTIVE } from '../constants';
import { pointTypeMap, choiceMap, rowMap, groupMap } from '../state/app.svelte';
import { setScoreValue } from './points';
import { removeCount } from './activation';

export function calcStackDiscount(scoreVal: number, operator: string = '', value: number = 0) {
    switch (operator) {
        case '1': return scoreVal - value;
        case '2': return scoreVal + value;
        case '3': return scoreVal * value;
        case '4': return scoreVal / value;
        case '5': return value;
        default: return scoreVal;
    }
}
export function deleteDiscount(score: Score) {
    delete score.tmpDiscount;
    delete score.discountTextA;
    delete score.discountTextB;
    delete score.dupTextA;
    delete score.dupTextB;
    delete score.discountedFrom;
    delete score.discountIsOn;
    delete score.discountScore;
    delete score.discountScoreCal;
    delete score.notStackableDiscount;
    delete score.discountShow;
    delete score.discountBeforeText;
    delete score.discountAfterText;
    delete score.isChangeDiscount;
    delete score.tmpDisScore;
    delete score.appliedDiscount;
    delete score.replaceText;
    delete score.hideDisValue;
    delete score.hideDisIcon;
    delete score.discountNum;
    delete score.discounts;
}
export async function emptyDiscount(localChoice: Choice | SelectableAddon, targetChoice: Choice | SelectableAddon) {
    const countSet = new Set<Choice | SelectableAddon>();
    for (let i = 0; i < targetChoice.scores.length; i++) {
        const score = targetChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point === 'undefined') continue;
        if (typeof score.discounts === 'undefined') continue;

        let scoreVal = score.discountIsOn && score.appliedDiscount && typeof score.discountScore !== 'undefined' ? score.discountScore : score.value;
        let disVal = score.value;
        let actVal = score.value;
        const actNum: number[] = [];
        let stackVal = score.value;
        const stackNum: number[] = [];
        let nonStackVal = score.value;
        let nonStackNum = DISABLED;
        let isDiscounted = false;

        for (let j = 0; j < score.discounts.length; j++) {
            const dc = score.discounts[j];

            if (dc.state !== FULL || dc.id === localChoice.id) {
                const inCount = dc.state === FULL && targetChoice.isSelectableMultiple && typeof localChoice.appliedDisChoices !== 'undefined' && localChoice.useDiscountCount && localChoice.countPerSelection && targetChoice.multipleUseVariable === localChoice.appliedDisChoices.filter(id => id === targetChoice.id).length;

                if ((inCount || dc.state === ACTIVE) && typeof score.discountScore !== 'undefined') {
                    scoreVal = score.discountScore;
                }

                if (dc.state === ACTIVE || inCount) {
                    actVal = calcStackDiscount(actVal, dc.operator, dc.value);
                    if (dc.useLowLimit) actVal = Math.max(actVal, dc.lowLimit);
                    actNum.push(j);
                }
                dc.state = INACTIVE;
                if (dc.stackable) {
                    for (let k = 0; k < dc.stack; k++) {
                        stackVal = calcStackDiscount(stackVal, dc.operator, dc.value);
                        if (dc.useLowLimit) stackVal = Math.max(stackVal, dc.lowLimit);
                    }
                    stackNum.push(j);
                } else {
                    let dcVal = calcStackDiscount(score.value, dc.operator, dc.value);
                    if (dc.useLowLimit) dcVal = Math.max(dcVal, dc.lowLimit);
                    if (nonStackNum === DISABLED || nonStackVal > dcVal) {
                        nonStackVal = dcVal;
                        nonStackNum = j;
                    }
                }
            }
        }

        if (nonStackNum !== DISABLED) {
            if (stackNum.length > 0) {
                if (nonStackVal > stackVal) {
                    for (let j = 0; j < stackNum.length; j++) {
                        score.discounts[stackNum[j]].state = ACTIVE;
                    }
                    disVal = stackVal;
                } else if (stackVal > nonStackVal) {
                    score.discounts[nonStackNum].state = ACTIVE;
                    disVal = nonStackVal;
                } else {
                    if (stackNum[0] > nonStackNum) {
                        score.discounts[nonStackNum].state = ACTIVE;
                        disVal = nonStackVal;
                    } else {
                        for (let j = 0; j < stackNum.length; j++) {
                            score.discounts[stackNum[j]].state = ACTIVE;
                        }
                        disVal = stackVal;
                    }
                }
            } else {
                score.discounts[nonStackNum].state = ACTIVE;
                disVal = nonStackVal;
            }
            isDiscounted = true;
        } else if (stackNum.length > 0) {
            for (let j = 0; j < stackNum.length; j++) {
                score.discounts[stackNum[j]].state = ACTIVE;
            }
            disVal = stackVal;
            isDiscounted = true;
        }

        if (isDiscounted) {
            disVal = point.allowFloat ? disVal : Math.floor(disVal);
            score.discountScore = disVal;
            if (targetChoice.isActive && disVal !== scoreVal) {
                if (actNum.length > 0) {
                    for (let j = 0; j < actNum.length; j++) {
                        const dc = score.discounts[actNum[j]];
                        if (dc.state !== ACTIVE) {
                            const cMap = choiceMap.get(dc.id);

                            if (typeof cMap !== 'undefined') {
                                countSet.add(cMap.choice);
                            }
                        }
                    }
                }
                score.tmpDisScore = scoreVal - disVal;
                score.isChangeDiscount = true;
            }
            score.appliedDiscount = true;
        } else {
            delete score.appliedDiscount;
        }
    }
    if (countSet.size > 0) {
        const arr = Array.from(countSet);
        for (let i = 0; i < arr.length; i++) {
            const dChoice = arr[i];

            await removeCount(targetChoice, dChoice);
        }
    }
}
export async function fillDiscount(localChoice: Choice | SelectableAddon, targetChoice: Choice | SelectableAddon) {
    for (let i = 0; i < targetChoice.scores.length; i++) {
        const score = targetChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point === 'undefined') continue;
        if (typeof score.discounts === 'undefined') continue;

        let disVal = score.value;
        let actVal = score.value;
        const actNum: number[] = [];
        let stackVal = score.value;
        const stackNum: number[] = [];
        let nonStackVal = score.value;
        let nonStackNum = DISABLED;
        let isDiscounted = false;

        for (let j = 0; j < score.discounts.length; j++) {
            const dc = score.discounts[j];
            if (dc.id === localChoice.id) {
                dc.state = FULL;
            } else {
                if (dc.state === ACTIVE) {
                    for (let k = 0; k < dc.stack; k++) {
                        actVal = calcStackDiscount(actVal, dc.operator, dc.value);
                        if (dc.useLowLimit) actVal = Math.max(actVal, dc.lowLimit);
                    }
                    actNum.push(j);
                } else if (dc.state === INACTIVE) {
                    if (dc.stackable) {
                        for (let k = 0; k < dc.stack; k++) {
                            stackVal = calcStackDiscount(stackVal, dc.operator, dc.value);
                            if (dc.useLowLimit) stackVal = Math.max(stackVal, dc.lowLimit);
                        }
                        stackNum.push(j);
                    } else {
                        let dcVal = calcStackDiscount(score.value, dc.operator, dc.value);
                        if (dc.useLowLimit) dcVal = Math.max(dcVal, dc.lowLimit);
                        if (nonStackNum === DISABLED || nonStackVal > dcVal) {
                            nonStackVal = dcVal;
                            nonStackNum = j;
                        }
                    }
                }
            }
        }

        if (actNum.length > 0) {
            disVal = actVal;
            isDiscounted = true;
            if (nonStackNum !== DISABLED) {
                if (actVal > nonStackVal) {
                    for (let j = 0; j < actNum.length; j++) {
                        const aDis = score.discounts[actNum[j]];

                        aDis.state = INACTIVE;
                    }
                    score.discounts[nonStackNum].state = ACTIVE;
                    disVal = actVal;
                }
            }
        } else {
            if (nonStackNum !== DISABLED) {
                if (stackNum.length > 0) {
                    if (nonStackVal > stackVal) {
                        for (let j = 0; j < stackNum.length; j++) {
                            score.discounts[stackNum[j]].state = ACTIVE;
                        }
                        disVal = stackVal;
                    } else if (stackVal > nonStackVal) {
                        score.discounts[nonStackNum].state = ACTIVE;
                        disVal = nonStackVal;
                    } else {
                        if (stackNum[0] > nonStackNum) {
                            score.discounts[nonStackNum].state = ACTIVE;
                            disVal = nonStackVal;
                        } else {
                            for (let j = 0; j < stackNum.length; j++) {
                                score.discounts[stackNum[j]].state = ACTIVE;
                            }
                            disVal = stackVal;
                        }
                    }
                } else {
                    score.discounts[nonStackNum].state = ACTIVE;
                    disVal = nonStackVal;
                }
                isDiscounted = true;
            } else if (stackNum.length > 0) {
                for (let j = 0; j < stackNum.length; j++) {
                    score.discounts[stackNum[j]].state = ACTIVE;
                }
                disVal = stackVal;
                isDiscounted = true;
            }
        }

        if (isDiscounted) {
            disVal = point.allowFloat ? disVal : Math.floor(disVal);
            if (score.discountScore !== disVal) {
                if (targetChoice.isActive) {
                    const scoreVal = typeof score.discountScore !== 'undefined' ? score.discountScore : score.value;
                    score.isChangeDiscount = true;
                    score.tmpDisScore = scoreVal - disVal;
                }
                score.discountScore = disVal;
                score.appliedDiscount = true;
            }
        } else {
            delete score.appliedDiscount;
            delete score.isChangeDiscount;
            delete score.tmpDisScore;
        }
    }
}
export function deselectDiscount(localChoice: Choice | SelectableAddon, targetChoice: Choice | SelectableAddon) {
    const countNum: number[] = [];
    for (let i = 0; i < targetChoice.scores.length; i++) {
        const score = targetChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point === 'undefined') continue;
        if (typeof score.discounts === 'undefined') continue;

        const idx = score.discounts.findIndex(item => item.id === localChoice.id);
        if (idx === -1) continue;

        const discount = score.discounts[idx];
        const checkMul = targetChoice.isSelectableMultiple && localChoice.useDiscountCount && localChoice.countPerSelection;
        const appliedNum = typeof localChoice.appliedDisChoices !== 'undefined' ? localChoice.appliedDisChoices.filter(id => id === targetChoice.id).length : 0;
        const inCount = discount.state === FULL && checkMul && appliedNum > 0;
        let scoreVal = (score.appliedDiscount || discount.state === ACTIVE || inCount) && typeof score.discountScore !== 'undefined' ? score.discountScore : score.value;
        let disVal = score.value;
        let actVal = score.value;
        let actNum: number[] = [];
        let stackVal = score.value;
        let stackNum: number[] = [];
        let nonStackVal = score.value;
        let nonStackNum = DISABLED;

        if (discount.stack > 1) {
            discount.stack -= 1;
            if (discount.state === INACTIVE || (discount.state === FULL && !targetChoice.isSelectableMultiple)) continue;
            if (!discount.stackable) {
                if (discount.count === DISABLED) continue;
                const leng = discount.count * discount.stack;

                if (typeof localChoice.appliedDisChoices !== 'undefined' && localChoice.appliedDisChoices.length > leng) {
                    for (let j = leng; j < localChoice.appliedDisChoices.length; j++) {
                        const id = localChoice.appliedDisChoices[j];

                        if (id === targetChoice.id) {
                            discount.state = FULL;
                            countNum.push(j);
                        }
                    }
                } else {
                    continue;
                }
            }
            if (countNum.length === 0 && discount.state === FULL) continue;
        } else {
            score.discounts.splice(idx, 1);
            if (discount.state === INACTIVE || (discount.state === FULL && !inCount)) {
                if (score.discounts.length === 0) deleteDiscount(score);
                continue;
            }
            if (checkMul && discount.state === FULL) {
                if (inCount && typeof localChoice.appliedDisChoices !== 'undefined') {
                    const leng = localChoice.appliedDisChoices.filter(id => id === targetChoice.id).length;
                    if (leng > 0) score.discountNum = leng;
                } else {
                    scoreVal = score.value;
                }
            }
        }

        for (let j = 0; j < score.discounts.length; j++) {
            const dc = score.discounts[j];

            if (dc.state === ACTIVE) {
                const num = dc.stackable ? dc.stack : 1;
                for (let k = 0; k < num; k++) {
                    actVal = calcStackDiscount(actVal, dc.operator, dc.value);
                    if (dc.useLowLimit) actVal = Math.max(actVal, dc.lowLimit);
                }
                actNum.push(j);
            } else if (dc.state === INACTIVE) {
                if (dc.stackable) {
                    for (let k = 0; k < dc.stack; k++) {
                        stackVal = calcStackDiscount(stackVal, dc.operator, dc.value);
                        if (dc.useLowLimit) stackVal = Math.max(stackVal, dc.lowLimit);
                    }
                    stackNum.push(j);
                } else {
                    let dcVal = calcStackDiscount(score.value, dc.operator, dc.value);
                    if (dc.useLowLimit) dcVal = Math.max(dcVal, dc.lowLimit);
                    if (nonStackVal > dcVal || nonStackNum === DISABLED) {
                        nonStackVal = dcVal;
                        nonStackNum = j;
                    }
                }
            }
        }

        if (actNum.length > 0) {
            if (nonStackNum !== -1) {
                if (actVal > nonStackVal) {
                    for (let j = 0; j < actNum.length; j++) {
                        const aDis = score.discounts[actNum[j]];

                        aDis.state = INACTIVE;
                    }
                    score.discounts[nonStackNum].state = ACTIVE;
                    disVal = nonStackVal;
                }
            } else {
                disVal = actVal;
            }
        } else {
            if (nonStackNum !== DISABLED) {
                if (stackNum.length > 0) {
                    if (nonStackVal > stackVal) {
                        for (let j = 0; j < stackNum.length; j++) {
                            score.discounts[stackNum[j]].state = ACTIVE;
                        }
                        disVal = stackVal;
                    } else if (stackVal > nonStackVal) {
                        score.discounts[nonStackNum].state = ACTIVE;
                        disVal = nonStackVal;
                    } else {
                        if (stackNum[0] > nonStackNum) {
                            score.discounts[nonStackNum].state = ACTIVE;
                            disVal = nonStackVal;
                        } else {
                            for (let j = 0; j < stackNum.length; j++) {
                                score.discounts[stackNum[j]].state = ACTIVE;
                            }
                            disVal = stackVal;
                        }
                    }
                } else {
                    score.discounts[nonStackNum].state = ACTIVE;
                    disVal = nonStackVal;
                }
            } else if (stackNum.length > 0) {
                for (let j = 0; j < stackNum.length; j++) {
                    score.discounts[stackNum[j]].state = ACTIVE;
                }
                disVal = stackVal;
            } else {
                delete score.appliedDiscount;
            }
        }
        if (targetChoice.isActive && scoreVal !== disVal) {
            disVal = point.allowFloat ? disVal : Math.floor(disVal);
            score.discountScore = disVal;
            score.tmpDisScore = scoreVal - disVal;
            score.isChangeDiscount = true;
        }
    }
    for (let i = countNum.length - 1; i >= 0; i--) {
        const idx = countNum[i];
        if (typeof localChoice.appliedDisChoices !== 'undefined') {
            localChoice.appliedDisChoices.splice(idx, 1);
        }
    }
}
export function selectDiscount(localChoice: Choice | SelectableAddon, targetChoice: Choice | SelectableAddon) {
    if (typeof localChoice.discountOperator === 'undefined' || typeof localChoice.discountValue === 'undefined') return;
    for (let i = 0; i < targetChoice.scores.length; i++) {
        const score = targetChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point === 'undefined') continue;
        if (score.isNotDiscountable) continue;
        if (typeof localChoice.discountPointTypes !== 'undefined' && localChoice.discountPointTypes.length > 0 && localChoice.discountPointTypes.indexOf(score.id) === -1) continue;
        if (typeof score.discounts === 'undefined') score.discounts = [];
        if (!score.setValue && (score.isRandom || score.useExpression)) {
            setScoreValue(point, score, targetChoice.isSelectableMultiple && targetChoice.isMultipleUseVariable, targetChoice.multipleUseVariable);
            score.setValue = false;
        }
        score.discountIsOn = true;

        let discount: Discount = {
            id: localChoice.id,
            state: INACTIVE,
            operator: localChoice.discountOperator,
            value: localChoice.discountValue,
            stackable: !!localChoice.stackableDiscount,
            stack: 1,
            count: localChoice.useDiscountCount && localChoice.discountCount ? localChoice.discountCount : DISABLED,
            useLowLimit: !!localChoice.discountLowLimitIsOn,
            lowLimit: localChoice.discountLowLimitIsOn && typeof localChoice.discountLowLimit !== 'undefined' ? localChoice.discountLowLimit : DISABLED,
            showDiscount: !!localChoice.discountShow,
            replaceText: !!localChoice.replaceScoreText,
            afterText: localChoice.discountAfterText || '',
            beforeText: localChoice.discountBeforeText || '',
            consolidate: !!localChoice.discountTextDuplicated,
            hideIcon: !!localChoice.hideScoreIcon,
            hideValue: !!localChoice.hideScoreValue,
            showOrig: !!localChoice.showOrigScore,
        }
        let scoreVal = score.appliedDiscount && typeof score.discountScore !== 'undefined' ? score.discountScore : score.value;
        const idx = score.discounts.findIndex(item => item.id === localChoice.id);
        let disVal = calcStackDiscount(score.value, discount.operator, discount.value);
        if (discount.useLowLimit) disVal = Math.max(disVal, discount.lowLimit);
        let actVal = score.value;
        let actNum: number[] = [];
        let stackVal = score.value;
        let stackNum: number[] = [];
        for (let j = 0; j < score.discounts.length; j++) {
            const dc = score.discounts[j];

            if (dc.state === ACTIVE) {
                const stack = dc.stackable ? dc.stack : 1
                for (let k = 0; k < stack; k++) {
                    actVal = calcStackDiscount(actVal, dc.operator, dc.value);
                    if (dc.useLowLimit) actVal = Math.max(actVal, dc.lowLimit);
                }
                actNum.push(j);
            } else if (dc.state === INACTIVE) {
                if (dc.stackable) {
                    for (let k = 0; k < dc.stack; k++) {
                        stackVal = calcStackDiscount(stackVal, dc.operator, dc.value);
                        if (dc.useLowLimit) stackVal = Math.max(stackVal, dc.lowLimit);
                    }
                    stackNum.push(j);
                }
            }
        }

        if (idx !== DISABLED) {
            const dc = score.discounts[idx];

            if (dc.stackable) {
                for (let j = 0; j < dc.stack; j++) {
                    disVal = calcStackDiscount(disVal, dc.operator, dc.value);
                    if (dc.useLowLimit) disVal = Math.max(disVal, dc.lowLimit);
                }
                if (dc.state === INACTIVE) {
                    if (actVal > disVal) {
                        dc.state = ACTIVE;
                        discount.state = ACTIVE;
                    }
                }
            } else {
                if (dc.state === FULL) {
                    dc.state = ACTIVE;
                    discount.state = ACTIVE;
                }
            }
            dc.stack += 1;
            discount = dc;
        } else {
            if (actNum.length > 0) {
                if (discount.stackable) {
                    if (score.discounts[actNum[0]].stackable) {
                        disVal = calcStackDiscount(actVal, discount.operator, discount.value);
                        if (discount.useLowLimit) disVal = Math.max(disVal, discount.lowLimit);
                        discount.state = ACTIVE;
                    } else {
                        if (stackNum.length > 0) {
                            disVal = calcStackDiscount(stackVal, discount.operator, discount.value);
                            if (discount.useLowLimit) disVal = Math.max(disVal, discount.lowLimit);
                            
                            if (actVal > disVal) {
                                for (let j = 0; j < stackNum.length; j++) {
                                    score.discounts[stackNum[j]].state = ACTIVE;
                                }
                                discount.state = ACTIVE;
                            }
                        } else {
                            if (actVal > disVal) {
                                discount.state = ACTIVE;
                            }
                        }
                    }
                } else {
                    if (actVal > disVal) {
                        discount.state = ACTIVE;
                    }
                }
                if (discount.state === ACTIVE) {
                    if (!score.discounts[actNum[0]].stackable || !discount.stackable) {
                        for (let j = 0; j < actNum.length; j++) {
                            score.discounts[j].state = INACTIVE;
                        }
                    }
                }
            } else {
                discount.state = ACTIVE;
            }

            score.discounts.push(discount);
        }

        if (discount.state === ACTIVE) {
            disVal = point.allowFloat ? disVal : Math.floor(disVal);
            score.discountScore = disVal;
            score.appliedDiscount = true;
            if (targetChoice.isActive) {
                score.tmpDisScore = scoreVal - disVal;
                score.isChangeDiscount = true;
                if (targetChoice.isSelectableMultiple && targetChoice.multipleUseVariable && !localChoice.countPerSelection) {
                    score.discountNum = targetChoice.multipleUseVariable;
                }
            }
        }
    }
}
export function expDiscount(point: PointType, score: Score) {
    if (typeof score.discounts === 'undefined') return;

    let disVal = score.value;
    let disCal = score.value;
    for (let i = 0; i < score.discounts.length; i++) {
        const discount = score.discounts[i];

        if (discount.state === ACTIVE) {
            disCal = calcStackDiscount(disCal, discount.operator, discount.value);
            disVal = disCal;
            if (discount.useLowLimit) disVal = Math.max(disVal, discount.lowLimit);
        }
    }
    disVal = point.allowFloat ? disVal : Math.floor(disVal);
    score.discountScore = disVal;
}
export function deselectDiscountOther(localChoice: Choice | SelectableAddon) {
    if (!localChoice.discountOther) return;
    if (typeof localChoice.discountOperator === 'undefined' || typeof localChoice.discountValue === 'undefined') return;

    if (localChoice.isDisChoices) {
        const dList = new Set<string>();
        if (typeof localChoice.discountRows !== 'undefined') {
            for (let i = 0; i < localChoice.discountRows.length; i++) {
                const dRow = rowMap.get(localChoice.discountRows[i]);
                if (typeof dRow !== 'undefined') {
                    for (let j = 0; j < dRow.objects.length; j++) {
                        const dChoice = dRow.objects[j];
                        deselectDiscount(localChoice, dChoice);
                        dList.add(dChoice.id);
                    }
                }
            }
        }
        if (typeof localChoice.discountChoices !== 'undefined') {
            for (let i = 0; i < localChoice.discountChoices.length; i++) {
                if (!dList.has(localChoice.discountChoices[i])) {
                    const cMap = choiceMap.get(localChoice.discountChoices[i]);
                    if (typeof cMap !== 'undefined') {
                        deselectDiscount(localChoice, cMap.choice);
                    }
                }
            }
        }
    } else {
        if (typeof localChoice.discountGroups !== 'undefined') {
            for (let i = 0; i < localChoice.discountGroups.length; i++) {
                const groupData = groupMap.get(localChoice.discountGroups[i]);
                if (typeof groupData !== 'undefined') {
                    for (let j = 0; j < groupData.elements.length; j++) {
                        const cMap = choiceMap.get(groupData.elements[j]);
                        if (typeof cMap !== 'undefined') {
                            deselectDiscount(localChoice, cMap.choice);
                        }
                    }
                }
            }
        }
    }
}
export function selectDiscountOther(localChoice: Choice | SelectableAddon) {
    if (!localChoice.discountOther) return;
    if (typeof localChoice.discountOperator === 'undefined' || typeof localChoice.discountValue === 'undefined') return;

    if (localChoice.isDisChoices) {
        const dList = new Set<string>();
        if (typeof localChoice.discountRows !== 'undefined') {
            for (let i = 0; i < localChoice.discountRows.length; i++) {
                const dRow = rowMap.get(localChoice.discountRows[i]);
                if (typeof dRow !== 'undefined') {
                    for (let j = 0; j < dRow.objects.length; j++) {
                        const dChoice = dRow.objects[j];
                        selectDiscount(localChoice, dChoice);
                        dList.add(dChoice.id);
                    }
                }
            }
        }
        if (typeof localChoice.discountChoices !== 'undefined') {
            for (let i = 0; i < localChoice.discountChoices.length; i++) {
                if (!dList.has(localChoice.discountChoices[i])) {
                    const cMap = choiceMap.get(localChoice.discountChoices[i]);
                    if (typeof cMap !== 'undefined') {
                        selectDiscount(localChoice, cMap.choice);
                    }
                }
            }
        }
    } else {
        if (typeof localChoice.discountGroups !== 'undefined') {
            for (let i = 0; i < localChoice.discountGroups.length; i++) {
                const groupData = groupMap.get(localChoice.discountGroups[i]);
                if (typeof groupData !== 'undefined') {
                    for (let j = 0; j < groupData.elements.length; j++) {
                        const cMap = choiceMap.get(groupData.elements[j]);
                        if (typeof cMap !== 'undefined') {
                            selectDiscount(localChoice, cMap.choice);
                        }
                    }
                }
            }
        }
    }
}
