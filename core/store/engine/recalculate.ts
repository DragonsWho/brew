// After a choice changes: scores of the other selected choices whose requirement, discount or formula it has changed.
// Points of a score are taken ("charged") per use; `score.isActive` / `score.isActiveMul[use]` say whether they are.
import { plainText } from '../text/html';
import { ACTIVE, DISABLED, FULL, INACTIVE } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { type ActivatedMap, type ChoiceOptions, type PointType, type Row, type Score, type TempScore } from '../types';
import { activatedMap, app, choiceMap, pointTypeMap, tmpActivatedMap } from '../state/app.svelte';
import { snackbarVariables } from '../state/ui.svelte';
import { addCount, updateCount } from './activation';
import { deleteDiscount, expDiscount } from './discount';
import { setScoreValue, setVariables } from './points';
import { checkRequirements } from './requirements';
import { deselectObject, deselectQue, selectedOneLess } from './select';
import { type AnyChoice, isCounted } from './targets';

/** One score of a selected choice. While a build loads, points may go below zero on the way. */
export interface At { choice: AnyChoice; row: Row; score: Score; point: PointType; isLoad?: boolean }

export const hasUses = (c: AnyChoice) => isCounted(c) && typeof c.numMultipleTimesMinus !== 'undefined';
const forUse = (score: Score, use: number, value: number) => score.multiplyByTimes ? value * (use + 1) : value;
export const rounded = (point: PointType, value: number) => point.allowFloat ? value : Math.floor(value);

/** A score has paid `value` for this use, or that much more. The price may change later: what is given back is what was paid (known-issues #47). */
export function pay(score: Score, value: number, use = 0) {
    if (!score.paid) score.paid = []; // read back below: the stored array is a proxy
    score.paid[use] = value;
}
export function payMore(score: Score, value: number, use = 0) {
    if (score.paid?.[use] !== undefined) score.paid[use] += value;
}

/** Choices behind the discounts of this score that count the discounted choices. */
export function discounters(score: Score, isIn: (state: number) => boolean = (state) => state === ACTIVE): AnyChoice[] {
    if (!score.appliedDiscount || !score.discounts) return [];
    return score.discounts.filter((dc) => dc.count !== DISABLED && isIn(dc.state)).flatMap((dc) => choiceMap.get(dc.id)?.choice ?? []);
}

// Deselects a single-select choice; a forced one is first moved back to tmpActivatedMap.
async function deselectForced(aChoice: AnyChoice, aRow: Row, newOptions: ChoiceOptions) {
    if (aChoice.forcedActivated) {
        delete aChoice.forcedActivated;
        tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
    }
    await deselectObject(aChoice, aRow, newOptions);
}

// One step less of a multi-select choice; a forced one also returns the step to tmpActivatedMap.
async function lessForced(aChoice: AnyChoice, aRow: Row, newOptions: ChoiceOptions) {
    if (aChoice.forcedActivated) {
        aChoice.numMultipleTimesMinus!--; // callers checked it is defined
        await selectedOneLess(aChoice, aRow, newOptions);

        const tmpAct = tmpActivatedMap.get(aChoice.id);
        if (typeof tmpAct !== 'undefined') {
            tmpAct.multiple += 1;
        } else {
            tmpActivatedMap.set(aChoice.id, {multiple: 1, activatedFrom: aChoice.activatedFrom});
        }
    } else {
        await selectedOneLess(aChoice, aRow, newOptions);
    }
}

// These four run without waiting: deselections nobody waits for (addAllowedChoice) must not come in between. They return
// true when they stopped because the points would go below zero; the caller then awaits stepBack.

/** Charges the score, or gives it back, for every use where that is not done yet; `own`: only the newest use. */
function chargeUses({ choice, score, point, isLoad }: At, charge: boolean, value: (use: number) => number, own: boolean, moved: TempScore) {
    if (typeof score.isActiveMul === 'undefined') {
        if (!charge) return false;
        score.isActiveMul = [];
    }
    const last = choice.multipleUseVariable - 1;
    for (let use = last; use >= 0 && !(own && use < last); use--) {
        if (!!score.isActiveMul[use] === charge) continue;

        const val = charge ? forUse(score, use, value(use)) : score.paid?.[use] ?? forUse(score, use, value(use));
        // Also with `charge`, where the points go down: upstream's sign.
        if (!isLoad && point.belowZeroNotAllowed && point.startingSum + val < 0) return true;
        point.startingSum += charge ? -val : val;
        moved.set(score.id, val);
        pay(score, charge ? val : 0, use);
        score.isActiveMul[use] = charge;
    }
    return false;
}

/** chargeUses, or the same for a choice without uses. */
export function setCharged(at: At, charge: boolean, value: (use: number) => number, own: boolean, moved: TempScore) {
    const { choice, score, point, isLoad } = at;
    if (hasUses(choice)) return chargeUses(at, charge, value, own, moved);
    if (choice.isSelectableMultiple || !!score.isActive === charge) return false;

    const val = charge ? value(0) : score.paid?.[0] ?? value(0);
    if (!isLoad && point.belowZeroNotAllowed && point.startingSum + (charge ? -val : val) < 0) return true;
    point.startingSum += charge ? -val : val;
    moved.set(score.id, val);
    if (charge) {
        score.isActive = true;
        pay(score, val);
    } else {
        delete score.isActive;
        delete score.paid;
    }
    return false;
}

/** The value of a charged score went down by `diff`: gives that back for the first `uses` uses. */
export function shiftUses({ choice, score, point, isLoad }: At, diff: number | ((use: number) => number), uses: number) {
    let hit = false, total = 0, last = 0;
    for (let use = uses - 1; use >= 0; use--) {
        if (!score.isActiveMul?.[use]) continue;

        const val = forUse(score, use, typeof diff === 'number' ? diff : diff(use));
        hit = true;
        if (!isLoad && point.belowZeroNotAllowed && point.startingSum + val < 0) return { hit, total, last, below: true };
        point.startingSum += val;
        payMore(score, -val, use);
        total += val;
        last = val;
    }
    return { hit, total, last, below: false };
}

/** How much less the formula asks now, without a discount and with it; undefined: as much as before. */
export interface Change { bare: number; lessened: number }
export function recount({ choice, score, point }: At, use: number): Change | undefined {
    const value = score.value, price = score.discountScore;
    setScoreValue(point, score, isCounted(choice), use);
    if (value === score.value) return;
    if (price !== undefined) expDiscount(point, score);
    return { bare: rounded(point, value) - rounded(point, score.value), lessened: price === undefined ? 0 : price - score.discountScore! };
}
/** A formula gives another value now: moves the points of the uses already charged. */
export function shiftValue(at: At, { bare, lessened }: Change, moved: TempScore) {
    const { choice, score, point, isLoad } = at;
    const isLess = !!score.appliedDiscount && score.discountScore !== undefined;
    if (hasUses(choice)) {
        const covered = isLess ? Infinity : discountedUses(choice, score);
        const { hit, last, below } = shiftUses(at, (use) => use < covered ? lessened : bare, choice.multipleUseVariable);
        if (last) moved.set(score.id, last);
        return { hit, below };
    }
    if (choice.isSelectableMultiple || !score.isActive) return { hit: false, below: false };

    const diff = score.paid?.[0] === undefined ? isLess ? lessened : bare : score.paid[0] - rounded(point, isLess ? score.discountScore! : score.value);
    if (!isLoad && point.belowZeroNotAllowed && point.startingSum + diff < 0) return { hit: true, below: true };
    point.startingSum += diff;
    payMore(score, -diff);
    moved.set(score.id, diff);
    return { hit: true, below: false };
}

const stepBack = ({ choice, row }: At, options: ChoiceOptions) => hasUses(choice) ? lessForced(choice, row, options) : deselectForced(choice, row, options);

/** What is taken with a few differences, without a copy: a copy for every price is most of a click when hundreds are taken. */
function overActivated() {
    const changed = new Map<string, ActivatedMap | undefined>();
    return {
        get: (id: string) => changed.has(id) ? changed.get(id) : activatedMap.get(id),
        has: (id: string) => changed.has(id) ? changed.get(id) !== undefined : activatedMap.has(id),
        set: (id: string, value: ActivatedMap) => { changed.set(id, value); },
        delete: (id: string) => { changed.set(id, undefined); },
    } as unknown as SvelteMap<string, ActivatedMap>; // requirements and setVariables use nothing else
}

/** The requirement of a score as it was before localChoice was selected (or deselected) and moved `lPoint` by `lValue`. */
function wasMetBefore(score: Score, localChoice: AnyChoice, localRow: Row, isSelected: boolean, lPoint: PointType | undefined, lValue: number) {
    // Most of them: asked for every price of every selected choice at every click. Variables are really set and set back below, and what
    // another choice has made of them in between is lost: that stays as it was.
    if (!score.requireds?.length && !localChoice.isChangeVariables) {
        // The same rounding as below: 1.6666666666666667 becomes 1.666666666666667, as ever.
        if (lPoint && !Number.isInteger(lPoint.startingSum + lValue)) lPoint.startingSum = lPoint.startingSum + lValue - lValue;
        return true;
    }
    const map = overActivated();
    const counted = isCounted(localChoice);
    const now = counted ? localChoice.multipleUseVariable : Number(isSelected);
    const was = isSelected ? now - 1 : now + 1;
    const flips = was === 0 || now === 0;
    const setsVariables = flips && was >= 0 && now >= 0; // not for uses below zero

    if (was === 0) map.delete(localChoice.id);
    else map.set(localChoice.id, {multiple: counted ? was : 0});
    if (flips) localRow.currentChoices += was === 0 ? -1 : 1;
    if (setsVariables) setVariables(localChoice, was !== 0, map);
    if (lPoint) lPoint.startingSum += lValue;

    const result = checkRequirements(score.requireds, map);

    if (flips) localRow.currentChoices -= was === 0 ? -1 : 1;
    if (setsVariables) setVariables(localChoice, was === 0, map);
    if (lPoint) lPoint.startingSum -= lValue;
    return result;
}

/** How many uses of the choice a counting discount ("per selection") covers when it does not cover all. */
function discountedUses(choice: AnyChoice, score: Score) {
    if (!isCounted(choice) || !score.discounts || typeof score.discountScore === 'undefined') return 0;
    return Math.max(0, ...score.discounts.map((dc) => {
        const by = dc.state === FULL && dc.count !== DISABLED ? choiceMap.get(dc.id)?.choice : undefined;
        return by?.countPerSelection ? (by.appliedDisChoices ?? []).filter((id) => id === choice.id).length : 0;
    }));
}

/** Recounts the discounts the choice no longer takes part in, then counts it for the new ones. */
export async function applyDiscountSets(choice: AnyChoice, added: Set<AnyChoice>, removed: Set<AnyChoice>, timesOf: (by: AnyChoice) => number = () => 1) {
    for (const by of removed) if (!added.has(by)) await updateCount(choice, by);
    for (const by of added) for (let i = timesOf(by); i > 0; i--) await addCount(choice, by);
}

const noteUpdate = (choice: AnyChoice, list: string[]) => {
    if (!choice.hideScoreUpdate && choice.title !== '') list.push(list.length === 0 ? `Scores Updated On: ${choice.title}` : `, ${choice.title}`);
};
// At the top recursion level shows the "Scores Updated On" snackbar and clears the list.
function showScoresUpdated(count: number, scoreUpdate: string[]) {
    if (count === 0) {
        if (scoreUpdate.length > 0 && !app.hideScoresUpdated) {
            snackbarVariables.labelText = plainText(scoreUpdate.join(''));
            snackbarVariables.isOpen = true;
        }
        scoreUpdate.splice(0);
    }
}

export async function deselectUpdateScore(localChoice: AnyChoice, localRow: Row, tmpScores: TempScore, count: number, changedScores = new Set<string>(), scoreUpdate: string[] = [], options: ChoiceOptions) {
    const newOptions = {...options, isOverDlg: true, isOverImg: true};

    for (const id of [...activatedMap.keys()]) {
        const cMap = choiceMap.get(id);
        if (!cMap?.choice.isActive) continue;

        const { choice: aChoice, row: aRow } = cMap;
        const isSelf = localChoice.id === id;
        const moved: TempScore = new SvelteMap();
        const added = new Set<AnyChoice>();
        const removed = new Set<AnyChoice>();
        let isChanged = false;

        for (const aScore of aChoice.scores) {
            if (isSelf ? aScore.isNotRecalculateSelf : aScore.isNotRecalculatable) continue;
            const point = pointTypeMap.get(aScore.id);
            if (typeof point === 'undefined') continue;
            const at: At = { choice: aChoice, row: aRow, score: aScore, point };

            if (aScore.isChangeDiscount && (isCounted(aChoice) || aScore.isActive) && typeof aScore.tmpDisScore !== 'undefined' && !isSelf) {
                if (hasUses(aChoice)) {
                    const { hit, total, below } = shiftUses(at, aScore.tmpDisScore, usesLosingDiscount(aChoice, aScore));
                    if (below) await stepBack(at, newOptions);
                    delete aScore.isChangeDiscount;
                    delete aScore.tmpDisScore;
                    if (!aChoice.isActive) break;

                    moved.set(aScore.id, total);
                    if (hit) isChanged = true;
                } else if (!aChoice.isSelectableMultiple) {
                    if (point.belowZeroNotAllowed && point.startingSum + aScore.tmpDisScore < 0) {
                        await deselectForced(aChoice, aRow, newOptions);
                    } else {
                        point.startingSum += aScore.tmpDisScore;
                        payMore(aScore, -aScore.tmpDisScore);
                        moved.set(aScore.id, aScore.tmpDisScore);
                        delete aScore.isChangeDiscount;
                        delete aScore.tmpDisScore;
                    }
                    if (!aChoice.isActive) break;
                    isChanged = true;
                }
                if (isChanged) for (const by of discounters(aScore)) if (!deselectQue.has(by.id)) added.add(by);
            } else {
                delete aScore.isChangeDiscount;
                delete aScore.tmpDisScore;
            }

            if (!changedScores.has(aScore.idx) && !(isSelf && isCounted(localChoice))) {
                for (const lScore of localChoice.scores.length > 0 ? localChoice.scores : [undefined]) {
                    if (!aChoice.isActive) break;

                    const lPoint = lScore && pointTypeMap.get(lScore.id);
                    if (lScore && !lPoint) continue;
                    const lValue = lScore ? moved.get(lScore.id) || tmpScores.get(lScore.id) || 0 : 0;

                    const isMet = checkRequirements(aScore.requireds);
                    if (wasMetBefore(aScore, localChoice, localRow, false, lPoint, lValue) === isMet) continue;

                    if (!aScore.setValue) setScoreValue(point, aScore, isCounted(aChoice), aChoice.multipleUseVariable);
                    const isDiscounted = typeof aScore.discountScore !== 'undefined' && (aScore.appliedDiscount || discountedUses(aChoice, aScore) > 0);
                    const value = rounded(point, isDiscounted ? aScore.discountScore! : aScore.value);

                    if (isMet) {
                        if (setCharged(at, true, () => value, false, moved)) await stepBack(at, newOptions);
                        for (const by of discounters(aScore)) added.add(by);
                    } else {
                        if (setCharged(at, false, () => value, false, moved)) {
                            // A forced choice is not remembered here, unlike everywhere else.
                            if (!hasUses(aChoice)) delete aChoice.forcedActivated;
                            await stepBack(at, newOptions);
                        }
                        if (aScore.setValue) delete aScore.setValue;
                        for (const by of discounters(aScore)) if (!added.has(by)) removed.add(by);
                    }
                    isChanged = true;
                    changedScores.add(aScore.idx);
                }
            }

            if (!isChanged && aScore.useExpression) {
                const change = recount(at, aChoice.multipleUseVariable - 1);
                if (change) {
                    const { hit, below } = shiftValue(at, change, moved);
                    if (below) await stepBack(at, newOptions);
                    if (hit) {
                        isChanged = true;
                        changedScores.add(aScore.idx);
                    }
                }
            }
            if (aScore.discounts && aScore.discounts.length === 0) deleteDiscount(aScore);
        }

        await applyDiscountSets(aChoice, added, removed);
        if (isChanged) {
            noteUpdate(aChoice, scoreUpdate);
            await deselectUpdateScore(aChoice, aRow, moved, count + 1, changedScores, scoreUpdate, options);
        }
    }
    showScoresUpdated(count, scoreUpdate);
}

/** Uses whose points change with a discount that ended. */
function usesLosingDiscount(choice: AnyChoice, score: Score) {
    if (score.discounts && score.discounts.length > 0) {
        for (const dc of score.discounts) {
            const by = dc.state === INACTIVE ? undefined : choiceMap.get(dc.id)?.choice;
            if (!by?.countPerSelection || !by.appliedDisChoices) continue;
            const uses = by.appliedDisChoices.filter((id) => id === choice.id).length;
            if (uses > 0) return uses;
        }
    } else if (typeof score.discountNum !== 'undefined') {
        const uses = score.discountNum;
        delete score.discountNum;
        return uses;
    }
    return choice.multipleUseVariable;
}

/** Uses whose points change with a discount that began. */
function usesGettingDiscount(choice: AnyChoice, score: Score) {
    for (const dc of score.discounts ?? []) {
        const by = dc.state === INACTIVE ? undefined : choiceMap.get(dc.id)?.choice;
        if (!by) continue;
        if (typeof by.discountCount !== 'undefined' && by.countPerSelection) return Math.min(choice.multipleUseVariable, by.discountCount);
        if (dc.state === ACTIVE && !by.countPerSelection && typeof score.discountNum !== 'undefined') {
            const uses = score.discountNum;
            delete score.discountNum;
            return uses;
        }
    }
    return choice.multipleUseVariable;
}

/** localChoice null: a row button has changed the one point type in tmpScores. */
export async function selectUpdateScore(localChoice: AnyChoice | null, localRow: Row, tmpScores: TempScore, count: number, changedScores = new Set<string>(), scoreUpdate: string[] = [], options: ChoiceOptions) {
    const newOptions = {...options, isOverDlg: true, isOverImg: true};

    for (const id of [...activatedMap.keys()]) {
        const cMap = choiceMap.get(id);
        if (typeof cMap === 'undefined') continue;

        const { choice: aChoice, row: aRow } = cMap;
        const isSelf = localChoice?.id === id;
        const moved: TempScore = new SvelteMap();
        const added = new Set<AnyChoice>();
        const removed = new Set<AnyChoice>();
        let isChanged = false;
        if (localChoice?.useDiscountCount && !localChoice.appliedDisChoices) localChoice.appliedDisChoices = [];

        for (const aScore of aChoice.scores) {
            if (localChoice && (isSelf ? aScore.isNotRecalculateSelf : aScore.isNotRecalculatable)) continue;
            const point = pointTypeMap.get(aScore.id);
            if (typeof point === 'undefined') continue;
            const at: At = { choice: aChoice, row: aRow, score: aScore, point };

            if (aScore.appliedDiscount && aScore.isChangeDiscount && (isCounted(aChoice) || aScore.isActive) && typeof aScore.tmpDisScore !== 'undefined' && localChoice && !isSelf) {
                if (hasUses(aChoice)) {
                    const { hit, total, below } = shiftUses(at, aScore.tmpDisScore, usesGettingDiscount(aChoice, aScore));
                    if (below) await stepBack(at, newOptions);
                    if (hit) isChanged = true;
                    moved.set(aScore.id, total);
                } else if (!aChoice.isSelectableMultiple) {
                    if (point.belowZeroNotAllowed && point.startingSum + aScore.tmpDisScore < 0) {
                        await deselectForced(aChoice, aRow, options);
                    } else {
                        point.startingSum += aScore.tmpDisScore;
                        payMore(aScore, -aScore.tmpDisScore);
                        moved.set(aScore.id, aScore.tmpDisScore);
                    }
                    isChanged = true;
                }
                if (isChanged) for (const by of discounters(aScore)) added.add(by);
            }
            delete aScore.isChangeDiscount;
            delete aScore.tmpDisScore;
            if (aScore.discounts && aScore.discounts.length === 0) deleteDiscount(aScore);

            if (!aChoice.isActive) break;

            let change: Change | undefined;
            if (!changedScores.has(aScore.idx)) {
                if (aScore.useExpression) change = recount(at, aChoice.multipleUseVariable - 1);

                for (const lScore of localChoice && localChoice.scores.length > 0 ? localChoice.scores : [undefined]) {
                    if (!aChoice.isActive) break;

                    const lPoint = lScore && pointTypeMap.get(lScore.id);
                    if (lScore && !lPoint) continue;

                    const isMet = checkRequirements(aScore.requireds);
                    let wasMet: boolean;
                    if (localChoice) {
                        const lValue = lScore ? moved.get(lScore.id) || tmpScores.get(lScore.id) || 0 : 0;
                        wasMet = wasMetBefore(aScore, localChoice, localRow, true, lPoint, lValue);
                    } else {
                        const [[rId, rValue] = ['', 0]] = tmpScores;
                        const rPoint = pointTypeMap.get(rId);
                        if (rPoint) rPoint.startingSum -= rValue;
                        wasMet = checkRequirements(aScore.requireds);
                        if (rPoint) rPoint.startingSum += rValue;
                    }
                    if (wasMet === isMet) continue;

                    if (!aScore.setValue) setScoreValue(point, aScore, isCounted(aChoice), aChoice.multipleUseVariable - 1);
                    const base = rounded(point, aScore.discountIsOn && typeof aScore.discountScore !== 'undefined' && aScore.appliedDiscount ? aScore.discountScore : aScore.value);
                    const discounted = discountedUses(aChoice, aScore);
                    const value = (use: number) => use < discounted ? rounded(point, aScore.discountScore!) : base;

                    if (setCharged(at, isMet, value, isSelf, moved)) await stepBack(at, newOptions);
                    if (isMet) {
                        for (const by of discounters(aScore)) added.add(by);
                    } else {
                        if (aScore.setValue) delete aScore.setValue;
                        for (const by of discounters(aScore, (state) => state !== INACTIVE)) if (!added.has(by)) removed.add(by);
                    }
                    isChanged = true;
                    changedScores.add(aScore.idx);
                }
            }
            if (change && !isChanged) {
                const { hit, below } = shiftValue(at, change, moved);
                if (below) await stepBack(at, newOptions);
                if (hit) {
                    isChanged = true;
                    changedScores.add(aScore.idx);
                }
            }
        }

        await applyDiscountSets(aChoice, added, removed);
        if (isChanged) {
            noteUpdate(aChoice, scoreUpdate);
            await selectUpdateScore(aChoice, aRow, moved, count + 1, changedScores, scoreUpdate, options);
        }
    }
    showScoresUpdated(count, scoreUpdate);
}
