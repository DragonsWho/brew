import { playSet } from './play-state';
import { type Choice, type Row, type ActivatedMap, type PointType, type ChoiceOptions, type Addon } from '../types';
import { DISABLED, SUBTRACT, ADD } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { activatedMap, pointTypeMap, choiceMap, wordMap, app, tmpActivatedMap } from '../state/app.svelte';
import { imgDialog } from '../state/ui.svelte';
import { checkRequirements } from './requirements';
import { playSfxOnDeselect, playSfxOnSelect } from '../media/sfx';
import { expDiscount, deselectDiscountOther, selectDiscountOther } from './discount';
import { checkPoints, checkAddons, giveBackLate, setVariables, deselectCalculateScore, deselectModifyPoint, selectCalculateScore, selectModifyPoint } from './points';
import { cleanActivated } from './activation';
import { deselectUpdateScore, selectUpdateScore } from './recalculate';
import { cancelPendingDeselect, beginSelectionMutation, isEndless, registerPendingDeselect, activateTempChoices, waitForSelectionDelay, releasePendingDeselect, endSelectionMutation, addTempActivationRequest, applyForcedActivation } from './selection-queue';
import { deselectActivateOther, deselectMissingReq, addAllowedChoice, deselectEffectProc, deselectHideContent, openWordDialog, openImgDialog, selectActivateOther, selectDeactivateOther, selectEffectProc, selectHideContent, selectScroll, deactivateSelf } from './effects';
import { duplicateRow } from '../editing/rows';
import { type AnyChoice } from './targets';

/** Does the choice take one of the allowed choices of its row? */
export const countsInRow = (c: AnyChoice) => typeof c.parentId === 'undefined' ? !c.isCountDisabled : c.countAsChoice;

/** A result row shows choices of other rows: the row the choice lives in. */
const ownRow = (c: AnyChoice, row: Row) => (row.isResultRow && choiceMap.get(c.id)?.row) || row;

/** Allowed choices of `row`, with those the choice itself adds to the clicked row. */
function allowedWith(c: AnyChoice, row: Row, clicked: Row) {
    const adds = c.addToAllowChoice && typeof c.numbAddToAllowChoice !== 'undefined' && c.idOfAllowChoice?.includes(clicked.id);
    return row.allowedChoices + (adds ? c.numbAddToAllowChoice! : 0);
}

function checkAddonDeselectable(localChoice: Choice, localRow: Row) {
    if (!localChoice.addons || localChoice.addons.length === 0) return true;

    let result = true;
    for (let i = 0; i < localChoice.addons.length; i++) {
        const addon = localChoice.addons[i];
        if (!addon.isSelectable) continue;
        if (!addon.isActive) continue;
        if (addon.activateThisChoice && addon.activateThisChoice.split(',').indexOf(localChoice.id) !== -1) continue;
        if (addon.selectOnce) return false;
        if (addon.forcedActivated) return false;

        if (addon.isSelectableMultiple && addon.isMultipleUseVariable) {
            const pNum = addon.multipleUseVariable;
            for (let i = 0; i < Math.abs(pNum); i++) {
                if (pNum > 0) {
                    result = result && checkDeselectable(addon, localRow);
                } else {
                    result = result && checkSelectable(addon, localRow);
                }
            }
        } else {
            result = result && checkDeselectable(addon, localRow);
        }

        if (!result) return false;
    }
    return result;
}
function checkDeselectable(localChoice: AnyChoice, localRow: Row): boolean {
    const isChoice = typeof localChoice.parentId === 'undefined';
    const pointCheck = checkPoints(localChoice, false);
    const addonCheck = isChoice ? checkAddonDeselectable(localChoice as Choice, localRow) : true;
    if (!pointCheck || !addonCheck) return false;

    return true;
}
function checkSelectable(localChoice: AnyChoice, localRow: Row, aMap: SvelteMap<string, ActivatedMap> = new SvelteMap([...activatedMap].map(([key, value]) => [key, {...value}])), pMap: SvelteMap<string, PointType> = new SvelteMap([...pointTypeMap].map(([key, value]) => [key, {...value}]))): boolean {
    const isChoice = typeof localChoice.parentId === 'undefined';
    const countCheck = countsInRow(localChoice);
    const reqCheck = checkRequirements(localChoice.requireds) && !localRow.isInfoRow;
    if (!reqCheck) return false;

    const origRow = ownRow(localChoice, localRow);
    const allowedNum = allowedWith(localChoice, origRow, localRow);

    if (!isChoice) {
        const cMap = choiceMap.get(localChoice.parentId);

        if (typeof cMap !== 'undefined') {
            const pChoice = cMap.choice;
            const pRow = cMap.row;

            if (!pChoice.isActive) {
                const isMul = pChoice.isSelectableMultiple && pChoice.isMultipleUseVariable;
                if (!checkSelectable(pChoice, pRow, aMap, pMap)) return false;

                aMap.set(pChoice.id, { multiple: isMul ? 1 : 0 });

                for (let i = 0; i < localChoice.scores.length; i++) {
                    const score = localChoice.scores[i];

                    if (checkRequirements(score.requireds)) {
                        const point = pMap.get(score.id);
                        if (typeof point !== 'undefined') {
                            let val = score.value;
                            if (score.useExpression && score.setValue) {
                                expDiscount(point, score);
                            }

                            if (score.discountIsOn && score.appliedDiscount && typeof score.discountScore !== 'undefined' && typeof score.discounts !== 'undefined') {
                                val = score.discountScore;
                            }
                            val = point.allowFloat ? val : Math.floor(val);
                            point.startingSum -= val;
                        }
                    }
                }
            }
        }
    }

    if (countCheck && allowedNum > 0 && origRow.currentChoices >= allowedNum) {
        let deselectable = false;
        for (const [id] of aMap) {
            const cMap = choiceMap.get(id);

            if (typeof cMap !== 'undefined') {
                const aRow = cMap.row;
                if (aRow.id !== origRow.id) continue;

                const aChoice = cMap.choice;

                if (countsInRow(aChoice)) {
                    if (!aChoice.forcedActivated && !aChoice.selectOnce && !aChoice.notDeselectedByReq && aChoice.id !== localChoice.parentId) {
                        if (aChoice.isSelectableMultiple) {
                            let counter = aChoice.multipleUseVariable;
                            for (let i = 0; i < counter; i++) {
                                deselectable = checkDeselectable(aChoice, origRow);
                            }
                        } else {
                            deselectable = checkDeselectable(aChoice, origRow);
                        }
                        if (deselectable) {
                            break;
                        }
                    }
                }
            }
        }
        if (!deselectable) {
            return false;
        }
    }

    return checkPoints(localChoice, true);
}
export const deselectQue = new Set<string>();
// Undo every use of a choice: a multi-use counter steps back to 0 (down when positive, up when
// negative, count taken before the first step), anything else is deselected.
async function undoChoice(c: AnyChoice, row: Row, opts: ChoiceOptions) {
    if (c.isSelectableMultiple && c.isMultipleUseVariable) {
        const pNum = c.multipleUseVariable;
        for (let i = 0; i < Math.abs(pNum); i++) {
            if (pNum > 0) {
                await selectedOneLess(c, row, opts);
            } else {
                await selectedOneMore(c, row, opts);
            }
        }
    } else {
        await deselectObject(c, row, opts);
    }
}

// Row full: deselect this row's other free choices (not forced, not select-once, not the parent, not
// linked) until one slot opens. Shared by selectObject and selectedOneMore.
async function freeRowSlot(localChoice: AnyChoice, origRow: Row, options: ChoiceOptions) {
    const newOptions = {...options};
    newOptions.isOverDlg = true;
    newOptions.isOverImg = true;

    for (const [id] of activatedMap) {
        const cMap = choiceMap.get(id);

        if (typeof cMap !== 'undefined') {
            const aRow = cMap.row;
            if (aRow.id !== origRow.id) continue;

            const aChoice = cMap.choice;

            if (countsInRow(aChoice)) {
                if (!aChoice.forcedActivated && !aChoice.selectOnce && !aChoice.notDeselectedByReq && aChoice.id !== localChoice.parentId && options.linkedObjects.indexOf(aChoice.id) === -1) {
                    if (aChoice.isSelectableMultiple) {
                        let counter = aChoice.multipleUseVariable;
                        for (let i = 0; i < counter; i++) {
                            await selectedOneLess(aChoice, origRow, newOptions);
                        }
                    } else {
                        await deselectObject(aChoice, origRow, newOptions);
                    }
                    if (!aChoice.isActive) {
                        break;
                    }
                }
            }
        }
    }
}

// The steps selectObject/selectedOneMore and deselectObject/selectedOneLess share. The async ones are awaited only when
// they have something to wait for: without a delay or a dialog a click changes the choice before it returns.

/** Waits; false = the wait was called off. */
async function waited(ms: number, signal?: AbortSignal) {
    try {
        await waitForSelectionDelay(ms, signal);
        return true;
    } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return false;
        throw e;
    }
}

/** "Fade transition" of a choice, up to the moment the screen is covered. */
async function faded(c: AnyChoice, signal?: AbortSignal) {
    app.fadeTransitionColor = c.fadeTransitionColor || '000000FF';
    app.fadeTransitionTime = typeof c.fadeInTransitionTime === 'undefined' ? 0.25 : c.fadeInTransitionTime / 1000;
    app.fadeTransitionIsOn = true;

    try {
        return await waited(app.fadeTransitionTime * 1000, signal);
    } finally {
        if (typeof c.fadeOutTransitionTime !== 'undefined') app.fadeTransitionTime = c.fadeOutTransitionTime / 1000;
        app.fadeTransitionIsOn = false;
    }
}

function setWord(c: AnyChoice, text: string | undefined) {
    const word = typeof c.idOfTheTextfieldWord === 'undefined' ? undefined : wordMap.get(c.idOfTheTextfieldWord);
    if (word) playSet('words', word, 'replaceText', text || '');
}

/** An addon needs its parent: selects it. */
async function selectParent({ choice, row }: { choice: AnyChoice; row: Row }, options: ChoiceOptions, signal?: AbortSignal) {
    if (choice.isSelectableMultiple) {
        await selectedOneMore(choice, row, {...options}, signal);
    } else {
        await selectObject(choice, row, {...options, fromAddon: true}, signal);
    }
    return choice.isActive;
}

/** The parent that goes together with this deselected addon. */
function parentToDeselect(addon: AnyChoice) {
    const parent = !addon.isActive && addon.parentId ? choiceMap.get(addon.parentId)?.choice as Choice | undefined : undefined;
    if (!parent?.isActive) return;
    if (addon.deselectParent || (parent.deselectWhenNoAddon && !parent.addons.some((a) => (a as Addon).isActive))) return parent;
}

/** "Select after a delay". A forced selection (it has a signal) may wait next to a clicked one. */
async function selectDelayPassed(c: AnyChoice, signal?: AbortSignal) {
    if (signal) return waited(c.selectDelayTime!, signal);
    if (c.selectDelayTimer) return false;

    c.selectDelayTimer = true;
    try {
        return await waited(c.selectDelayTime!);
    } finally {
        delete c.selectDelayTimer;
    }
}

async function deselectDelayPassed(c: AnyChoice, signal?: AbortSignal) {
    c.deselectDelayTimer = true;
    try {
        return await waited(c.deselectDelayTime!, signal);
    } finally {
        delete c.deselectDelayTimer;
    }
}

/** The player's text and "are you sure" dialogs before a selection; false = cancelled. */
async function askSelect(c: AnyChoice, askText: boolean | undefined, options: ChoiceOptions) {
    if (askText) {
        const result = await openWordDialog(c, {isWord: true, isForced: options.isForced});
        if (result.status === 'cancel') return false;
        if (result.status === 'accept') c.wordChangeSelect = result.wordText;
    }
    if (c.confirmIsOn) {
        const result = await openWordDialog(c, {isWord: false, isForced: options.isForced});
        if (result.status === 'cancel') return false;
    }
    return true;
}

/** A click on a selected choice with a text or an uploaded image edits it; true = the player chose to deselect. */
async function askDeselect(c: AnyChoice) {
    if (c.customTextfieldIsOn) {
        const result = await openWordDialog(c, {isWord: true, isDeselect: true});
        if (result.status === 'cancel') return false;
        if (result.status === 'accept' && c.idOfTheTextfieldWord) {
            c.wordChangeSelect = result.wordText;
            setWord(c, result.wordText);
            return false;
        }
    }
    if (c.isImageUpload) {
        const result = await openImgDialog(c, {isDeselect: true});
        if (result.status !== 'deselect') return false;
    }
    return true;
}

/** What a choice shows from its first use on, after its styles: word, image upload, backpack button, all addons. */
function turnOn(c: AnyChoice) {
    if (c.textfieldIsOn) setWord(c, c.wordChangeSelect);
    if (c.isImageUpload) {
        c.defaultImage = c.image;
        imgDialog.currentDialog = 'appImageUpload';
        imgDialog.data = c;
        imgDialog.imgProp = 'image';
    }
    if (c.backpackBtnRequirement) app.btnBackpackIsOn += 1;
    if (c.showAllAddons) app.showAllAddons += 1;
}

function turnOff(c: AnyChoice) {
    deselectEffectProc(c);
    deselectHideContent(c);
    if (c.textfieldIsOn) setWord(c, c.wordChangeDeselect);
    if (c.isImageUpload && typeof c.defaultImage !== 'undefined') c.image = c.defaultImage;
    if (c.backpackBtnRequirement && typeof app.btnBackpackIsOn !== 'undefined') app.btnBackpackIsOn -= 1;
    if (c.showAllAddons && typeof app.showAllAddons !== 'undefined') app.showAllAddons -= 1;
}

/** The points do not allow the choice: its rolled values are rolled again next time. */
function forgetRolls(c: AnyChoice) {
    for (const score of c.scores) if (score.setValue) delete score.setValue;
}

const isLinked = (c: AnyChoice, options: ChoiceOptions) => options.linkedObjects.indexOf(c.id) !== -1;
/** The choice that started the chain is reached again: the chain is over. */
function closeChain(c: AnyChoice, options: ChoiceOptions) {
    if (options.linkedObjects.indexOf(c.id) === 0) options.linkedObjects.splice(0);
}

export async function deselectObject(localChoice: AnyChoice, localRow: Row, options: ChoiceOptions) {
    if (deselectQue.has(localChoice.id)) {
        cancelPendingDeselect(localChoice.id);
        return;
    }

    if (!localChoice.isActive) return;

    deselectQue.add(localChoice.id);
    beginSelectionMutation();

    let pendingController: AbortController | undefined;
    const getDeselectSignal = () => {
        if (!pendingController) pendingController = registerPendingDeselect(localChoice.id);
        return pendingController.signal;
    };

    try {
        if (!checkDeselectable(localChoice, localRow)) return;
        if (typeof localChoice.parentId === 'undefined' && !await checkAddons(localChoice as Choice, localRow, options)) return;

        if (localChoice.isDeselectDelayed && typeof localChoice.deselectDelayTime !== 'undefined') {
            if (localChoice.deselectDelayTimer) return;
            if (!await deselectDelayPassed(localChoice, getDeselectSignal())) return;
        }

        if (!options.isOverDlg && (localChoice.customTextfieldIsOn || localChoice.isImageUpload) && !await askDeselect(localChoice)) return;

        if (!isLinked(localChoice, options)) {
            if (localChoice.isFadeTransition && !await faded(localChoice, getDeselectSignal())) return;

            if (pendingController?.signal.aborted) return;
            if (pendingController) releasePendingDeselect(localChoice.id, pendingController);
            await applyDeselect(localChoice, localRow, options);
        }
        closeChain(localChoice, options);
    } finally {
        if (pendingController) releasePendingDeselect(localChoice.id, pendingController);
        deselectQue.delete(localChoice.id);
        await endSelectionMutation(options);
    }
}

async function applyDeselect(localChoice: AnyChoice, localRow: Row, options: ChoiceOptions) {
    playSfxOnDeselect(localChoice);
    const tmpScores = new SvelteMap<string, number>();

    setVariables(localChoice, false);
    await deselectCalculateScore(localChoice, tmpScores, {isMultiple: false, isPos: false, selNum: DISABLED});
    await deselectActivateOther(localChoice, options);
    deselectDiscountOther(localChoice);

    localChoice.isActive = false;
    if (countsInRow(localChoice)) localRow.currentChoices -= 1;
    activatedMap.delete(localChoice.id);
    await giveBackLate(localChoice, tmpScores);

    await deselectMissingReq(localChoice.id, options);
    deselectModifyPoint(localChoice);
    addAllowedChoice(localChoice, options, SUBTRACT);
    turnOff(localChoice);

    await deselectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
    await activateTempChoices(options);
    delete localChoice.appliedDisChoices;
    if (localChoice.isAutoActive) tmpActivatedMap.set(localChoice.id, {multiple: 0});

    const parent = parentToDeselect(localChoice);
    if (parent) await undoChoice(parent, localRow, {...options, fromAddon: true, isOverDlg: true, isOverImg: true});
}

/** A forced selection that is not possible now waits for its chance in tmpActivatedMap. */
function keepForced(c: AnyChoice, options: ChoiceOptions, multiple: number) {
    if (options.isForced && !options.isAllowDeselect && !options.fromTemp) addTempActivationRequest(c.id, multiple, options.isAllowDeselect);
}

function parentToSelect(addon: AnyChoice) {
    const parent = typeof addon.parentId === 'undefined' ? undefined : choiceMap.get(addon.parentId);
    return parent?.choice.isActive ? undefined : parent;
}

export async function selectObject(localChoice: AnyChoice, localRow: Row, options: ChoiceOptions, signal?: AbortSignal) {
    if (signal?.aborted) return;
    if (cancelPendingDeselect(localChoice.id) || isEndless()) return;
    beginSelectionMutation();

    try {
        if (!checkSelectable(localChoice, localRow)) return keepForced(localChoice, options, 0);

        const origRow = ownRow(localChoice, localRow);
        const allowedNum = allowedWith(localChoice, origRow, localRow);
        const parent = parentToSelect(localChoice);
        if (parent && !await selectParent(parent, options, signal)) return keepForced(localChoice, options, 0);

        if (countsInRow(localChoice) && allowedNum > 0 && origRow.currentChoices >= allowedNum) {
            await freeRowSlot(localChoice, origRow, options);
        }

        if (!checkPoints(localChoice, true)) {
            forgetRolls(localChoice);
            return keepForced(localChoice, options, 0);
        }

        if (localChoice.isSelectDelayed && typeof localChoice.selectDelayTime !== 'undefined' && !await selectDelayPassed(localChoice, signal)) return;

        const askText = localChoice.customTextfieldIsOn;
        if ((askText || localChoice.confirmIsOn) && !await askSelect(localChoice, askText, options)) return;

        if (!isLinked(localChoice, options)) {
            if (localChoice.isFadeTransition && !await faded(localChoice, signal)) return;
            await applySelect(localChoice, localRow, origRow, options);
        }
        closeChain(localChoice, options);
    } finally {
        await endSelectionMutation(options);
    }
}

async function applySelect(localChoice: AnyChoice, localRow: Row, origRow: Row, options: ChoiceOptions) {
    playSfxOnSelect(localChoice);
    const tmpScores = new SvelteMap<string, number>();

    localChoice.isActive = true;
    applyForcedActivation(localChoice, options);
    options.fromAddon = false;
    activatedMap.set(localChoice.id, {multiple: 0});
    tmpActivatedMap.delete(localChoice.id);
    if (countsInRow(localChoice)) origRow.currentChoices += 1;

    setVariables(localChoice, true);
    selectDiscountOther(localChoice);
    await selectCalculateScore(localChoice, tmpScores, {isMultiple: false, isPos: false, selNum: DISABLED});
    if (localChoice.duplicateRow) duplicateRow(localChoice);
    addAllowedChoice(localChoice, options, ADD);

    await selectActivateOther(localChoice, options);
    await selectDeactivateOther(localChoice, options);
    await deselectMissingReq(localChoice.id, options);

    selectModifyPoint(localChoice);
    selectEffectProc(localChoice);
    selectHideContent(localChoice);
    selectScroll(localChoice, options);
    turnOn(localChoice);

    if (localChoice.cleanACtivatedOnSelect) await cleanActivated();

    await selectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
    await activateTempChoices(options);

    // What it changed may have broken its own requirement.
    if (!checkRequirements(localChoice.requireds) && localChoice.isActive) {
        if (localChoice.forcedActivated) {
            delete localChoice.forcedActivated;
            tmpActivatedMap.set(localChoice.id, { multiple: 0, activatedFrom: localChoice.activatedFrom });
        }
        await deselectObject(localChoice, origRow, options);
    }

    if (deactivateSelf.has(localChoice.id)) {
        if (localChoice.isActive) await deselectObject(localChoice, localRow, options);
        deactivateSelf.delete(localChoice.id);
    }
}

/** One use more of a multi-use choice; a "points" counter (multipleScoreId) only moves its point type. */
export async function selectedOneMore(localChoice: AnyChoice, localRow: Row, options: ChoiceOptions, signal?: AbortSignal, onStepCompleted?: () => void) {
    if (signal?.aborted || isEndless()) return;
    beginSelectionMutation();

    try {
        if (!checkSelectable(localChoice, localRow)) return keepForced(localChoice, options, 1);

        const origRow = ownRow(localChoice, localRow);
        const allowedNum = allowedWith(localChoice, origRow, localRow);
        const parent = parentToSelect(localChoice);
        if (parent && !await selectParent(parent, options, signal)) return keepForced(localChoice, options, 1);

        if (!localChoice.isActive && countsInRow(localChoice) && allowedNum > 0 && origRow.currentChoices >= allowedNum) {
            await freeRowSlot(localChoice, origRow, options);
        }

        if (!checkPoints(localChoice, true)) {
            forgetRolls(localChoice);
            return keepForced(localChoice, options, 1);
        }

        if (!localChoice.isMultipleUseVariable) {
            const point = typeof localChoice.multipleScoreId === 'undefined' ? undefined : pointTypeMap.get(localChoice.multipleScoreId);
            if (point) {
                if (typeof localChoice.numMultipleTimesPluss === 'undefined') localChoice.numMultipleTimesPluss = 0;
                if (localChoice.numMultipleTimesPluss > point.startingSum) point.startingSum += 1;
            }
            return;
        }

        if (typeof localChoice.multipleUseVariable === 'undefined') localChoice.multipleUseVariable = 0;
        if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
        if (typeof localChoice.numMultipleTimesPluss === 'undefined') localChoice.numMultipleTimesPluss = app.defaultChoiceMaxNum;

        if (localChoice.numMultipleTimesPluss <= localChoice.multipleUseVariable) return keepForced(localChoice, options, 1);

        if (localChoice.isSelectDelayed && typeof localChoice.selectDelayTime !== 'undefined' && !await selectDelayPassed(localChoice, signal)) return;

        const askText = localChoice.customTextfieldIsOn && !localChoice.isActive;
        if ((askText || localChoice.confirmIsOn) && !await askSelect(localChoice, askText, options)) return;

        if (!isLinked(localChoice, options)) {
            if (localChoice.isFadeTransition && !await faded(localChoice, signal)) return;
            if (signal?.aborted) return;

            const before = localChoice.multipleUseVariable;
            try {
                await applyOneMore(localChoice, localRow, origRow, options);
            } finally {
                if (localChoice.multipleUseVariable > before) onStepCompleted?.();
            }
        }
        closeChain(localChoice, options);
    } finally {
        await endSelectionMutation(options);
    }
}

async function applyOneMore(localChoice: AnyChoice, localRow: Row, origRow: Row, options: ChoiceOptions) {
    playSfxOnSelect(localChoice);
    const tmpScores = new SvelteMap<string, number>();
    const countCheck = countsInRow(localChoice);
    const wasActive = localChoice.isActive;
    const isPos = localChoice.multipleUseVariable >= 0;
    const selNum = Math.abs(localChoice.multipleUseVariable);

    localChoice.multipleUseVariable += 1;
    if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
    if (typeof localChoice.numMultipleTimesPluss === 'undefined') localChoice.numMultipleTimesPluss = app.defaultChoiceMaxNum;

    if (localChoice.multipleUseVariable === 0) {
        activatedMap.delete(localChoice.id);
        localChoice.isActive = false;
        if (countCheck) origRow.currentChoices -= 1;
    } else {
        if (localChoice.multipleUseVariable === 1) {
            localChoice.isActive = true;
            if (countCheck) origRow.currentChoices += 1;
        }
        activatedMap.set(localChoice.id, {multiple: localChoice.multipleUseVariable});

        const tmpAct = tmpActivatedMap.get(localChoice.id);
        if (typeof tmpAct !== 'undefined') {
            tmpAct.multiple -= 1;
            if (tmpAct.multiple === 0) tmpActivatedMap.delete(localChoice.id);
        }
        if (options.isForced && !options.isAllowDeselect && localChoice.numMultipleTimesMinus < localChoice.numMultipleTimesPluss) {
            localChoice.numMultipleTimesMinus += 1;
        }
    }

    if (!wasActive) setVariables(localChoice, true);
    if (isPos) selectDiscountOther(localChoice);
    await selectCalculateScore(localChoice, tmpScores, {isMultiple: true, isPos: isPos, selNum: selNum});
    addAllowedChoice(localChoice, options, ADD);

    if (isPos) {
        if (localChoice.duplicateRow) duplicateRow(localChoice);
        await selectActivateOther(localChoice, options);
        await selectDeactivateOther(localChoice, options);
    }
    await deselectMissingReq(localChoice.id, options);

    if (!wasActive) {
        selectEffectProc(localChoice);
        selectHideContent(localChoice);
        selectScroll(localChoice, options);
        turnOn(localChoice);
    }

    await selectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
    await activateTempChoices(options);

    // What it changed may have broken its own requirement.
    if (!checkRequirements(localChoice.requireds) && localChoice.isActive) await selectedOneLess(localChoice, origRow, options);

    if (!localChoice.isActive && localChoice.deselectParent && localChoice.parentId) {
        const parent = choiceMap.get(localChoice.parentId)?.choice;
        if (parent?.isActive) await undoChoice(parent, origRow, options);
    }

    const dSelf = deactivateSelf.get(localChoice.id);
    if (typeof dSelf !== 'undefined') {
        if (localChoice.isActive) {
            for (let i = 0; i < dSelf; i++) await selectedOneLess(localChoice, localRow, options);
        }
        deactivateSelf.delete(localChoice.id);
    }
}

/** One use less of a multi-use choice, see selectedOneMore. */
export async function selectedOneLess(localChoice: AnyChoice, localRow: Row, options: ChoiceOptions, signal?: AbortSignal) {
    if (signal?.aborted || deselectQue.has(localChoice.id)) return;
    deselectQue.add(localChoice.id);
    beginSelectionMutation();

    try {
        if (!checkDeselectable(localChoice, localRow)) return;
        if (typeof localChoice.parentId === 'undefined' && localChoice.multipleUseVariable === 1 && !await checkAddons(localChoice as Choice, localRow, options)) return;

        if (!localChoice.isMultipleUseVariable) {
            const point = typeof localChoice.multipleScoreId === 'undefined' ? undefined : pointTypeMap.get(localChoice.multipleScoreId);
            if (point) {
                if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
                if (point.startingSum > localChoice.numMultipleTimesMinus) point.startingSum -= 1;
            }
            return;
        }

        if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
        if (localChoice.multipleUseVariable <= localChoice.numMultipleTimesMinus) return;

        if (localChoice.isDeselectDelayed && typeof localChoice.deselectDelayTime !== 'undefined') {
            if (localChoice.deselectDelayTimer) return;
            if (!await deselectDelayPassed(localChoice, signal)) return;
        }

        const isLast = localChoice.multipleUseVariable === localChoice.numMultipleTimesMinus + 1;
        if (!options.isOverDlg && isLast && (localChoice.customTextfieldIsOn || localChoice.isImageUpload) && !await askDeselect(localChoice)) return;

        if (!isLinked(localChoice, options)) {
            if (localChoice.isFadeTransition && !await faded(localChoice, signal)) return;
            if (signal?.aborted) return;
            await applyOneLess(localChoice, localRow, options);
        }
        closeChain(localChoice, options);
    } finally {
        deselectQue.delete(localChoice.id);
        await endSelectionMutation(options);
    }
}

async function applyOneLess(localChoice: AnyChoice, localRow: Row, options: ChoiceOptions) {
    playSfxOnDeselect(localChoice);
    const tmpScores = new SvelteMap<string, number>();
    const countCheck = countsInRow(localChoice);
    const origRow = ownRow(localChoice, localRow);
    const isPos = localChoice.multipleUseVariable > 0;
    const selNum = Math.abs(localChoice.multipleUseVariable - 1);

    if (selNum === 0) setVariables(localChoice, false);
    await deselectCalculateScore(localChoice, tmpScores, {isMultiple: true, isPos: isPos, selNum: selNum});

    if (isPos) {
        await deselectActivateOther(localChoice, options);
        deselectDiscountOther(localChoice);
    }

    localChoice.multipleUseVariable -= 1;

    if (localChoice.multipleUseVariable === 0) {
        localChoice.isActive = false;
        if (countCheck) origRow.currentChoices -= 1;
        activatedMap.delete(localChoice.id);
    } else {
        if (localChoice.multipleUseVariable === -1) {
            localChoice.isActive = true;
            if (countCheck) origRow.currentChoices += 1;
        }
        activatedMap.set(localChoice.id, {multiple: localChoice.multipleUseVariable});
    }
    if (isPos) await giveBackLate(localChoice, tmpScores, selNum);

    await deselectMissingReq(localChoice.id, options);
    addAllowedChoice(localChoice, options, SUBTRACT);
    if (selNum === 0) turnOff(localChoice);

    await deselectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
    await activateTempChoices(options);

    const parent = parentToDeselect(localChoice);
    if (parent) await undoChoice(parent, localRow, {...options, isOverDlg: true, isOverImg: true});
}
