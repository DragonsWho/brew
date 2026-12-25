import { type Score, type Discount, type PointType } from '../types';
import { DISABLED, FULL, ACTIVE, INACTIVE } from '../constants';
import { pointTypeMap, choiceMap } from '../state/app.svelte';
import { setScoreValue } from './points';
import { removeCount } from './activation';
import { rounded } from './recalculate';
import { type AnyChoice, discountedBy, isCounted } from './targets';

export function calcStackDiscount(scoreVal: number, operator: string = '', value: number = 0) {
    switch (operator) {
        case '1': return scoreVal - value;
        case '2': return scoreVal + value;
        case '3': return scoreVal * value;
        case '4': return value === 0 ? scoreVal : scoreVal / value;
        case '5': return value;
        default: return scoreVal;
    }
}
/** The value after `times` uses of a discount, each kept above its lower limit. */
function discounted(value: number, dc: Discount, times = 1) {
    for (; times > 0; times--) {
        value = calcStackDiscount(value, dc.operator, dc.value);
        if (dc.useLowLimit) value = Math.max(value, dc.lowLimit);
    }
    return value;
}

/** Inactive discounts of a score, by index: all stackable ones together against the best single one. */
interface Rivals { stack: number[]; stackVal: number; single: number; singleVal: number }

const noRivals = (score: Score): Rivals => ({ stack: [], stackVal: score.value, single: DISABLED, singleVal: score.value });

function addRival(rivals: Rivals, score: Score, index: number) {
    const dc = score.discounts![index];
    if (dc.stackable) {
        rivals.stackVal = discounted(rivals.stackVal, dc, dc.stack);
        rivals.stack.push(index);
        return;
    }
    const value = discounted(score.value, dc);
    if (rivals.single === DISABLED || rivals.singleVal > value) {
        rivals.singleVal = value;
        rivals.single = index;
    }
}

function setState(discounts: Discount[], indexes: number[], state: number) {
    for (const index of indexes) discounts[index].state = state;
}

/** Activates the side with the lower value (equal: the one that came first) and returns the value; undefined = no rivals. */
function activateBest(discounts: Discount[], { stack, stackVal, single, singleVal }: Rivals) {
    if (single === DISABLED && stack.length === 0) return undefined;
    const isSingle = stack.length === 0 || (single !== DISABLED && !(singleVal > stackVal) && (stackVal > singleVal || stack[0] > single));
    setState(discounts, isSingle ? [single] : stack, ACTIVE);
    return isSingle ? singleVal : stackVal;
}

/** Some discounts are still active: they stay unless a single one is better now. Returns the value. */
function keepOrSwitch(discounts: Discount[], active: number[], activeVal: number, { single, singleVal }: Rivals) {
    if (single === DISABLED || activeVal <= singleVal) return activeVal;
    setState(discounts, active, INACTIVE);
    setState(discounts, [single], ACTIVE);
    return singleVal;
}

/** How many uses of the target a counting discount covers. */
export const covered = (by: AnyChoice, target: AnyChoice) => by.appliedDisChoices?.filter((id) => id === target.id).length ?? 0;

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
/** A counting discount has places again: its target may take it back. */
export async function emptyDiscount(localChoice: AnyChoice, targetChoice: AnyChoice) {
    const dropped = new Set<AnyChoice>();
    for (const score of targetChoice.scores) {
        const point = pointTypeMap.get(score.id);
        if (!point || !score.discounts) continue;

        let oldVal = score.discountIsOn && score.appliedDiscount && typeof score.discountScore !== 'undefined' ? score.discountScore : rounded(point, score.value);
        const wasActive: Discount[] = [];
        const rivals = noRivals(score);

        score.discounts.forEach((dc, i) => {
            if (dc.state === FULL && dc.id !== localChoice.id) return;

            const coversAll = dc.state === FULL && targetChoice.isSelectableMultiple && localChoice.appliedDisChoices && localChoice.useDiscountCount
                && localChoice.countPerSelection && targetChoice.multipleUseVariable === covered(localChoice, targetChoice);
            if (dc.state === ACTIVE || coversAll) {
                if (typeof score.discountScore !== 'undefined') oldVal = score.discountScore;
                wasActive.push(dc);
            }
            dc.state = INACTIVE;
            addRival(rivals, score, i);
        });

        const best = activateBest(score.discounts, rivals);
        if (best === undefined) {
            delete score.appliedDiscount;
            continue;
        }
        const newVal = rounded(point, best);
        score.discountScore = newVal;
        score.appliedDiscount = true;
        if (targetChoice.isActive && newVal !== oldVal) {
            for (const dc of wasActive) {
                const by = dc.state !== ACTIVE && choiceMap.get(dc.id)?.choice;
                if (by) dropped.add(by);
            }
            score.tmpDisScore = oldVal - newVal;
            score.isChangeDiscount = true;
        }
    }
    for (const by of dropped) await removeCount(targetChoice, by);
}

/** All places of a counting discount are taken: a target without a place goes on with its other discounts. */
export async function fillDiscount(localChoice: AnyChoice, targetChoice: AnyChoice) {
    for (const score of targetChoice.scores) {
        const point = pointTypeMap.get(score.id);
        if (!point || !score.discounts) continue;

        let activeVal = score.value;
        const active: number[] = [];
        const rivals = noRivals(score);

        score.discounts.forEach((dc, i) => {
            if (dc.id === localChoice.id) {
                dc.state = FULL;
            } else if (dc.state === ACTIVE) {
                activeVal = discounted(activeVal, dc, dc.stack);
                active.push(i);
            } else if (dc.state === INACTIVE) {
                addRival(rivals, score, i);
            }
        });

        let best: number | undefined;
        if (active.length === 0) {
            best = activateBest(score.discounts, rivals);
        } else {
            best = keepOrSwitch(score.discounts, active, activeVal, rivals);
        }

        if (best === undefined) {
            delete score.appliedDiscount;
            delete score.isChangeDiscount;
            delete score.tmpDisScore;
            continue;
        }
        const newVal = rounded(point, best);
        if (score.discountScore === newVal) continue;
        if (targetChoice.isActive) {
            score.isChangeDiscount = true;
            score.tmpDisScore = (score.discountScore ?? rounded(point, score.value)) - newVal;
        }
        score.discountScore = newVal;
        score.appliedDiscount = true;
    }
}

export function deselectDiscount(localChoice: AnyChoice, targetChoice: AnyChoice) {
    const freed = new Set<number>(); // places in appliedDisChoices; the scores of a choice share them
    for (const score of targetChoice.scores) {
        const point = pointTypeMap.get(score.id);
        if (!point || !score.discounts) continue;

        const idx = score.discounts.findIndex((dc) => dc.id === localChoice.id);
        if (idx === -1) continue;

        const discount = score.discounts[idx];
        const places = covered(localChoice, targetChoice);
        const inCount = discount.state === FULL && targetChoice.isSelectableMultiple && localChoice.useDiscountCount && localChoice.countPerSelection && places > 0;
        const oldVal = (score.appliedDiscount || discount.state === ACTIVE || inCount) && typeof score.discountScore !== 'undefined' ? score.discountScore : rounded(point, score.value);

        if (discount.stack > 1) {
            discount.stack -= 1;
            if (discount.state === INACTIVE || (discount.state === FULL && !targetChoice.isSelectableMultiple)) continue;
            let losesPlace = false;
            if (!discount.stackable) {
                const taken = localChoice.appliedDisChoices ?? [];
                const left = discount.count * discount.stack;
                if (discount.count === DISABLED || taken.length <= left) continue;

                for (let i = left; i < taken.length; i++) {
                    if (taken[i] !== targetChoice.id) continue;
                    discount.state = FULL;
                    freed.add(i);
                    losesPlace = true;
                }
            }
            if (!losesPlace && discount.state === FULL) continue;
        } else {
            score.discounts.splice(idx, 1);
            if (discount.state === INACTIVE || (discount.state === FULL && !inCount)) {
                if (score.discounts.length === 0) deleteDiscount(score);
                continue;
            }
            if (inCount) score.discountNum = places;
        }

        let activeVal = score.value;
        const active: number[] = [];
        const rivals = noRivals(score);
        score.discounts.forEach((dc, i) => {
            if (dc.state === ACTIVE) {
                activeVal = discounted(activeVal, dc, dc.stackable ? dc.stack : 1);
                active.push(i);
            } else if (dc.state === INACTIVE) {
                addRival(rivals, score, i);
            }
        });

        let newVal = score.value;
        if (active.length === 0) {
            const best = activateBest(score.discounts, rivals);
            if (best === undefined) delete score.appliedDiscount;
            else newVal = best;
        } else {
            newVal = keepOrSwitch(score.discounts, active, activeVal, rivals);
        }

        newVal = rounded(point, newVal);
        // Also for a card that is not taken: it would be sold for the price with the discount that is gone (known-issues #46).
        if (score.appliedDiscount) score.discountScore = newVal;
        if (targetChoice.isActive && oldVal !== newVal) {
            score.discountScore = newVal;
            score.tmpDisScore = oldVal - newVal;
            score.isChangeDiscount = true;
        }
    }
    if (freed.size > 0) localChoice.appliedDisChoices = localChoice.appliedDisChoices?.filter((_, i) => !freed.has(i));
}

export function selectDiscount(localChoice: AnyChoice, targetChoice: AnyChoice) {
    if (typeof localChoice.discountOperator === 'undefined' || typeof localChoice.discountValue === 'undefined') return;
    const types = localChoice.discountPointTypes;
    for (const score of targetChoice.scores) {
        const point = pointTypeMap.get(score.id);
        if (!point || score.isNotDiscountable) continue;
        if (types && types.length > 0 && !types.includes(score.id)) continue;
        if (!score.discounts) score.discounts = [];
        if (!score.setValue && (score.isRandom || score.useExpression)) {
            setScoreValue(point, score, isCounted(targetChoice), targetChoice.multipleUseVariable);
            score.setValue = false;
        }
        score.discountIsOn = true;

        const oldVal = score.appliedDiscount && typeof score.discountScore !== 'undefined' ? score.discountScore : rounded(point, score.value);
        let activeVal = score.value;
        const active: number[] = [];
        const rivals = noRivals(score);
        score.discounts.forEach((dc, i) => {
            if (dc.state === ACTIVE) {
                activeVal = discounted(activeVal, dc, dc.stackable ? dc.stack : 1);
                active.push(i);
            } else if (dc.state === INACTIVE && dc.stackable) {
                addRival(rivals, score, i);
            }
        });

        const fresh = newDiscount(localChoice, localChoice.discountOperator, localChoice.discountValue);
        let newVal = discounted(score.value, fresh);
        const same = score.discounts.find((dc) => dc.id === localChoice.id);
        if (same) {
            if (same.stackable) {
                newVal = discounted(newVal, same, same.stack);
                if (same.state === INACTIVE && activeVal > newVal) same.state = ACTIVE;
            } else if (same.state === FULL) {
                same.state = ACTIVE;
            }
            same.stack += 1;
        } else {
            const first = score.discounts[active[0]];
            if (!first) {
                fresh.state = ACTIVE;
            } else if (fresh.stackable && first.stackable) {
                newVal = discounted(activeVal, fresh);
                fresh.state = ACTIVE;
            } else {
                const joined = fresh.stackable ? rivals.stack : [];
                if (joined.length > 0) newVal = discounted(rivals.stackVal, fresh);
                if (activeVal > newVal) {
                    setState(score.discounts, active, INACTIVE);
                    setState(score.discounts, joined, ACTIVE);
                    fresh.state = ACTIVE;
                }
            }
            score.discounts.push(fresh);
        }

        if ((same ?? fresh).state !== ACTIVE) continue;
        newVal = rounded(point, newVal);
        score.discountScore = newVal;
        score.appliedDiscount = true;
        if (targetChoice.isActive) {
            score.tmpDisScore = oldVal - newVal;
            score.isChangeDiscount = true;
            if (targetChoice.isSelectableMultiple && targetChoice.multipleUseVariable && !localChoice.countPerSelection) {
                score.discountNum = targetChoice.multipleUseVariable;
            }
        }
    }
}

function newDiscount(by: AnyChoice, operator: string, value: number): Discount {
    return {
        id: by.id,
        state: INACTIVE,
        operator,
        value,
        stackable: !!by.stackableDiscount,
        stack: 1,
        count: by.useDiscountCount && by.discountCount ? by.discountCount : DISABLED,
        useLowLimit: !!by.discountLowLimitIsOn,
        lowLimit: by.discountLowLimitIsOn && typeof by.discountLowLimit !== 'undefined' ? by.discountLowLimit : DISABLED,
        showDiscount: !!by.discountShow,
        replaceText: !!by.replaceScoreText,
        afterText: by.discountAfterText || '',
        beforeText: by.discountBeforeText || '',
        consolidate: !!by.discountTextDuplicated,
        hideIcon: !!by.hideScoreIcon,
        hideValue: !!by.hideScoreValue,
        showOrig: !!by.showOrigScore,
    };
}

/** The discounted value of a score that has another value now: by its formula or a new roll. */
export function expDiscount(point: PointType, score: Score) {
    if (!score.discounts) return;
    // With no discount at work the price may still belong to the uses that a full one covers.
    const state = score.appliedDiscount || !score.discounts.some((dc) => dc.state === FULL) ? ACTIVE : FULL;
    const value = score.discounts.reduce((val, dc) => dc.state === state ? discounted(val, dc, dc.stackable ? dc.stack : 1) : val, score.value);
    score.discountScore = rounded(point, value);
}

// Runs apply (select/deselect discount) on every choice this choice discounts: rows+choices, or groups.
function applyDiscountOther(localChoice: AnyChoice, apply: (localChoice: AnyChoice, targetChoice: AnyChoice) => void) {
    if (!localChoice.discountOther) return;
    if (typeof localChoice.discountOperator === 'undefined' || typeof localChoice.discountValue === 'undefined') return;

    for (const { choice, again } of discountedBy(localChoice)) if (!again) apply(localChoice, choice);
}
export function deselectDiscountOther(localChoice: AnyChoice) {
    applyDiscountOther(localChoice, deselectDiscount);
}
export function selectDiscountOther(localChoice: AnyChoice) {
    applyDiscountOther(localChoice, selectDiscount);
}
