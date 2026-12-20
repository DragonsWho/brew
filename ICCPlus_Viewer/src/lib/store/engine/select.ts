import { type Choice, type Row, type SelectableAddon, type ActivatedMap, type PointType, type ChoiceOptions, type Addon, type TempScore } from '../types';
import { DISABLED, SUBTRACT, ADD, ACTIVE } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { activatedMap, pointTypeMap, choiceMap, wordMap, app, tmpActivatedMap, groupMap, rowMap, variableMap } from '../state/app.svelte';
import { imgDialog } from '../state/ui.svelte';
import { checkRequirements } from './requirements';
import { playSfxOnDeselect, playSfxOnSelect } from '../media/sfx';
import { expDiscount, deselectDiscountOther, selectDiscountOther } from './discount';
import { checkPoints, checkAddons, setVariables, deselectCalculateScore, deselectModifyPoint, selectCalculateScore, selectModifyPoint, setScoreValue } from './points';
import { deselectUpdateScore, cleanActivated, selectUpdateScore, updateCount, addCount } from './activation';
import { cancelPendingDeselect, beginSelectionMutation, registerPendingDeselect, activateTempChoices, waitForSelectionDelay, releasePendingDeselect, endSelectionMutation, addTempActivationRequest, applyForcedActivation } from './selection-queue';
import { deselectActivateOther, deselectMissingReq, addAllowedChoice, deselectEffectProc, deselectHideContent, openWordDialog, openImgDialog, selectActivateOther, selectDeactivateOther, selectEffectProc, selectHideContent, selectScroll, deactivateSelf } from './effects';
import { duplicateRow } from '../editing/rows';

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
function checkDeselectable(localChoice: Choice | SelectableAddon, localRow: Row): boolean {
    const isChoice = typeof localChoice.parentId === 'undefined';
    const pointCheck = checkPoints(localChoice, false);
    const addonCheck = isChoice ? checkAddonDeselectable(localChoice as Choice, localRow) : true;
    if (!pointCheck || !addonCheck) return false;

    return true;
}
function checkSelectable(localChoice: Choice | SelectableAddon, localRow: Row, aMap: SvelteMap<string, ActivatedMap> = new SvelteMap([...activatedMap].map(([key, value]) => [key, {...value}])), pMap: SvelteMap<string, PointType> = new SvelteMap([...pointTypeMap].map(([key, value]) => [key, {...value}]))): boolean {
    const isChoice = typeof localChoice.parentId === 'undefined';
    const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;
    const reqCheck = checkRequirements(localChoice.requireds) && !localRow.isInfoRow;
    if (!reqCheck) return false;

    let origRow = localRow;
    if (localRow.isResultRow) {
        const cMap = choiceMap.get(localChoice.id);

        if (typeof cMap !== 'undefined') {
            origRow = cMap.row;
        }
    }
    let allowedNum = origRow.allowedChoices;

    if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
        for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
            if (localChoice.idOfAllowChoice[i] === localRow.id) {
                allowedNum += localChoice.numbAddToAllowChoice;
                break;
            }
        }
    }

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

                if (typeof aChoice.parentId === 'undefined' ? !aChoice.isCountDisabled : aChoice.countAsChoice) {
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
export async function deselectObject(localChoice: Choice | SelectableAddon, localRow: Row, options: ChoiceOptions) {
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
        const isChoice = typeof localChoice.parentId === 'undefined';
        const deselectable = checkDeselectable(localChoice, localRow);
        if (!deselectable) {
            deselectQue.delete(localChoice.id);
            return;
        }

        const addonCheck = isChoice ? await checkAddons(localChoice as Choice, localRow, options) : true;
        if (!addonCheck) {
            deselectQue.delete(localChoice.id);
            return;
        }

        const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;

        const deselectProcess = async () => {
            playSfxOnDeselect(localChoice);
            const tmpScores = new SvelteMap<string, number>();

            setVariables(localChoice, false);

            await deselectCalculateScore(localChoice, tmpScores, {isMultiple: false, isPos: false, selNum: DISABLED});

            await deselectActivateOther(localChoice, options);

            deselectDiscountOther(localChoice);

            localChoice.isActive = false;
            if (countCheck) localRow.currentChoices -= 1;
            activatedMap.delete(localChoice.id);

            await deselectMissingReq(localChoice.id, options);

            deselectModifyPoint(localChoice);

            addAllowedChoice(localChoice, options, SUBTRACT);

            deselectEffectProc(localChoice);

            deselectHideContent(localChoice);

            if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
                const word = wordMap.get(localChoice.idOfTheTextfieldWord);
                if (typeof word !== 'undefined') {
                    word.replaceText = localChoice.wordChangeDeselect || '';
                }
            }

            if (localChoice.isImageUpload) {
                if (typeof localChoice.defaultImage !== 'undefined') localChoice.image = localChoice.defaultImage;
            }

            if (localChoice.backpackBtnRequirement) {
                if (typeof app.btnBackpackIsOn !== 'undefined') {
                    app.btnBackpackIsOn -= 1;
                }
            }

            if (localChoice.showAllAddons) {
                if (typeof app.showAllAddons !== 'undefined') {
                    app.showAllAddons -= 1;
                }
            }

            await deselectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
            await activateTempChoices(options);
            delete localChoice.appliedDisChoices;
            if (localChoice.isAutoActive) tmpActivatedMap.set(localChoice.id, {multiple: 0});

            if (!localChoice.isActive && localChoice.parentId) {
                const pMap = choiceMap.get(localChoice.parentId);

                if (typeof pMap !== 'undefined') {
                    const pChoice = pMap.choice;

                    if (pChoice.isActive) {
                        let deselect = localChoice.deselectParent;
                        let count = 0;

                        if (pChoice.deselectWhenNoAddon) {
                            for (let i = 0; i < pChoice.addons.length; i++) {
                                const cAddon = pChoice.addons[i] as Addon;

                                if (cAddon.isActive) {
                                    count++;
                                }
                            }

                            if (count === 0) deselect = true;
                        }

                        if (deselect) {
                            const newOptions = {...options};
                            newOptions.fromAddon = true;
                            newOptions.isOverDlg = true;
                            newOptions.isOverImg = true;
                            if (pChoice.isSelectableMultiple && pChoice.isMultipleUseVariable) {
                                const pNum = pChoice.multipleUseVariable;
                                for (let i = 0; i < Math.abs(pNum); i++) {
                                    if (pNum > 0) {
                                        await selectedOneLess(pChoice, localRow, newOptions);
                                    } else {
                                        await selectedOneMore(pChoice, localRow, newOptions);
                                    }
                                }
                            } else {
                                await deselectObject(pChoice, localRow, newOptions);
                            }
                        }
                    }
                }
            }
        }

        if (localChoice.isDeselectDelayed && typeof localChoice.deselectDelayTime !== 'undefined') {
            if (localChoice.deselectDelayTimer) return;

            localChoice.deselectDelayTimer = true;

            try {
                await waitForSelectionDelay(localChoice.deselectDelayTime, getDeselectSignal());
            } catch (e) {
                if (e instanceof DOMException && e.name === 'AbortError') {
                    return;
                }
                throw e;
            } finally {
                delete localChoice.deselectDelayTimer;
            }
        }

        if (!options.isOverDlg) {
            if (localChoice.customTextfieldIsOn) {
                const result = await openWordDialog(localChoice, {isWord: true, isDeselect: true});

                if (result.status === 'cancel') {
                    return;
                }
                if (result.status === 'accept' && localChoice.idOfTheTextfieldWord) {
                    localChoice.wordChangeSelect = result.wordText;
                    const word = wordMap.get(localChoice.idOfTheTextfieldWord);
                    if (typeof word !== 'undefined') {
                        word.replaceText = result.wordText;
                    }
                    return;
                }
            }
        
            if (localChoice.isImageUpload) {
                const result = await openImgDialog(localChoice, {isDeselect: true});

                if (result.status !== 'deselect') {
                    return;
                }
            }
        }

        if (options.linkedObjects.indexOf(localChoice.id) === -1) {
            if (localChoice.isFadeTransition) {
                if (typeof localChoice.fadeTransitionColor === 'undefined' || localChoice.fadeTransitionColor === '') {
                    app.fadeTransitionColor = '000000FF';
                } else {
                    app.fadeTransitionColor = localChoice.fadeTransitionColor;
                }

                if (typeof localChoice.fadeInTransitionTime === 'undefined') {
                    app.fadeTransitionTime = 0.25;
                } else {
                    app.fadeTransitionTime = localChoice.fadeInTransitionTime / 1000;
                }

                app.fadeTransitionIsOn = true;

                try {
                    await waitForSelectionDelay(app.fadeTransitionTime * 1000, getDeselectSignal());
                } catch (e) {
                    if (e instanceof DOMException && e.name === 'AbortError') {
                        return;
                    }
                    throw e;
                } finally {
                    if (typeof localChoice.fadeOutTransitionTime !== 'undefined') {
                        app.fadeTransitionTime = localChoice.fadeOutTransitionTime / 1000;
                    }
                    app.fadeTransitionIsOn = false;
                }
            }

            if (pendingController?.signal.aborted) return;
            if (pendingController) releasePendingDeselect(localChoice.id, pendingController);
            await deselectProcess();
        }
        if (options.linkedObjects.indexOf(localChoice.id) === 0) {
            options.linkedObjects.splice(0);
        }
    } finally {
        if (pendingController) releasePendingDeselect(localChoice.id, pendingController);
        deselectQue.delete(localChoice.id);
        await endSelectionMutation(options);
    }
}
export async function selectObject(localChoice: Choice | SelectableAddon, localRow: Row, options: ChoiceOptions, signal?: AbortSignal) {
    if (signal?.aborted) return;
    if (cancelPendingDeselect(localChoice.id)) return;
    beginSelectionMutation();

    try {
        const isChoice = typeof localChoice.parentId === 'undefined';
        const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;
        const tmpAdd = () => {
            if (options.isForced && !options.isAllowDeselect && !options.fromTemp) {
                addTempActivationRequest(localChoice.id, 0, options.isAllowDeselect);
            }
        }
        const selectable = checkSelectable(localChoice, localRow);

        if (!selectable) {
            tmpAdd();
            return;
        }

        let origRow = localRow;
        if (localRow.isResultRow) {
            const cMap = choiceMap.get(localChoice.id);

            if (typeof cMap !== 'undefined') {
                origRow = cMap.row;
            }
        }
        let allowedNum = origRow.allowedChoices;

        if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
            for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
                if (localChoice.idOfAllowChoice[i] === localRow.id) {
                    allowedNum += localChoice.numbAddToAllowChoice;
                    break;
                }
            }
        }

        if (!isChoice) {
            const cMap = choiceMap.get(localChoice.parentId);

            if (typeof cMap !== 'undefined') {
                const pChoice = cMap.choice;
                const pRow = cMap.row;

                if (!pChoice.isActive) {
                    const newOptions = {...options};
                    if (pChoice.isSelectableMultiple) {
                        await selectedOneMore(pChoice, pRow, newOptions, signal);
                    } else {
                        newOptions.fromAddon = true;
                        await selectObject(pChoice, pRow, newOptions, signal);
                    }
                    if (!pChoice.isActive) {
                        tmpAdd();
                        return;
                    }
                }
            }
        }

        if (countCheck && allowedNum > 0 && origRow.currentChoices >= allowedNum) {
            const newOptions = {...options};
            newOptions.isOverDlg = true;
            newOptions.isOverImg = true;

            for (const [id] of activatedMap) {
                const cMap = choiceMap.get(id);

                if (typeof cMap !== 'undefined') {
                    const aRow = cMap.row;
                    if (aRow.id !== origRow.id) continue;

                    const aChoice = cMap.choice;

                    if (typeof aChoice.parentId === 'undefined' ? !aChoice.isCountDisabled : aChoice.countAsChoice) {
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

        if (selectable) {
            const pointCheck = checkPoints(localChoice, true);
            if (pointCheck) {
                const selectProcess = async () => {
                    playSfxOnSelect(localChoice);
                    const tmpScores = new SvelteMap<string, number>();

                    localChoice.isActive = true;
                    applyForcedActivation(localChoice, options);
                    options.fromAddon = false;
                    activatedMap.set(localChoice.id, {multiple: 0});
                    tmpActivatedMap.delete(localChoice.id);
                    if (countCheck) origRow.currentChoices += 1;

                    setVariables(localChoice, true);

                    selectDiscountOther(localChoice);

                    await selectCalculateScore(localChoice, tmpScores, {isMultiple: false, isPos: false, selNum: DISABLED});

                    if (localChoice.duplicateRow) {
                        if (typeof localChoice.duplicateRowId !== 'undefined' && typeof localChoice.duplicateRowPlace !== 'undefined') {
                            duplicateRow(localChoice, origRow);
                        }
                    }

                    addAllowedChoice(localChoice, options, ADD);

                    await selectActivateOther(localChoice, options);

                    await selectDeactivateOther(localChoice, options);

                    await deselectMissingReq(localChoice.id, options);

                    selectModifyPoint(localChoice);

                    selectEffectProc(localChoice);

                    selectHideContent(localChoice);

                    selectScroll(localChoice, options);

                    if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
                        const word = wordMap.get(localChoice.idOfTheTextfieldWord);
                        if (typeof word !== 'undefined') {
                            word.replaceText = localChoice.wordChangeSelect || '';
                        }
                    }

                    if (localChoice.isImageUpload) {
                        localChoice.defaultImage = localChoice.image;
                        imgDialog.currentDialog = 'appImageUpload';
                        imgDialog.data = localChoice;
                        imgDialog.imgProp = 'image';
                    }

                    if (localChoice.backpackBtnRequirement) {
                        app.btnBackpackIsOn += 1;
                    }

                    if (localChoice.showAllAddons) {
                        app.showAllAddons += 1;
                    }

                    if (localChoice.cleanACtivatedOnSelect) {
                        await cleanActivated();
                    }

                    await selectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
                    await activateTempChoices(options);
                    
                    if (!checkRequirements(localChoice.requireds) && localChoice.isActive) {
                        if (localChoice.forcedActivated) {
                            delete localChoice.forcedActivated;
                            tmpActivatedMap.set(localChoice.id, { multiple: 0, activatedFrom: localChoice.activatedFrom });
                        }
                        await deselectObject(localChoice, origRow, options);
                    }

                    const dSelf = deactivateSelf.get(localChoice.id);
                    if (typeof dSelf !== 'undefined') {
                        if (localChoice.isActive) {
                            await deselectObject(localChoice, localRow, options);
                        }
                        deactivateSelf.delete(localChoice.id);
                    }
                }

                if (localChoice.isSelectDelayed && typeof localChoice.selectDelayTime !== 'undefined') {
                    const ownsDelayTimer = !signal;

                    if (ownsDelayTimer && localChoice.selectDelayTimer) return;
                    if (ownsDelayTimer) localChoice.selectDelayTimer = true;
                    try {
                        await waitForSelectionDelay(localChoice.selectDelayTime, signal);
                    } catch (e) {
                        if (e instanceof DOMException && e.name === 'AbortError') {
                            return;
                        }
                        throw e;
                    } finally {
                        if (ownsDelayTimer) delete localChoice.selectDelayTimer;
                    }
                }

                if (localChoice.customTextfieldIsOn) {
                    const result = await openWordDialog(localChoice, {isWord: true, isForced: options.isForced});

                    if (result.status === 'cancel') return;
                    if (result.status === 'accept') localChoice.wordChangeSelect = result.wordText;
                }

                if (localChoice.confirmIsOn) {
                    const result = await openWordDialog(localChoice, {isWord: false, isForced: options.isForced});

                    if (result.status === 'cancel') return;
                }

                if (options.linkedObjects.indexOf(localChoice.id) === -1) {
                    if (localChoice.isFadeTransition) {
                        if (typeof localChoice.fadeTransitionColor === 'undefined' || localChoice.fadeTransitionColor === '') {
                            app.fadeTransitionColor = '000000FF';
                        } else {
                            app.fadeTransitionColor = localChoice.fadeTransitionColor;
                        }

                        if (typeof localChoice.fadeInTransitionTime === 'undefined') {
                            app.fadeTransitionTime = 0.25;
                        } else {
                            app.fadeTransitionTime = localChoice.fadeInTransitionTime / 1000;
                        }

                        app.fadeTransitionIsOn = true;

                        try {
                            await waitForSelectionDelay(app.fadeTransitionTime * 1000, signal);
                        } catch (e) {
                            if (e instanceof DOMException && e.name === 'AbortError') {
                                return;
                            }
                            throw e;
                        } finally {
                            if (typeof localChoice.fadeOutTransitionTime !== 'undefined') {
                                app.fadeTransitionTime = localChoice.fadeOutTransitionTime / 1000;
                            }
                            app.fadeTransitionIsOn = false;
                        }
                    }
                    await selectProcess();
                }
                if (options.linkedObjects.indexOf(localChoice.id) === 0) {
                    options.linkedObjects.splice(0);
                }
            } else {
                for (let i = 0; i < localChoice.scores.length; i++) {
                    const score = localChoice.scores[i];
                    if (score.setValue) delete score.setValue;
                }
                tmpAdd();
            }
        } else {
            tmpAdd();
        }
    } finally {
        await endSelectionMutation(options);
    }
}
export async function selectedOneMore(localChoice: Choice | SelectableAddon, localRow: Row, options: ChoiceOptions, signal?: AbortSignal, onStepCompleted?: () => void) {
    if (signal?.aborted) return;
    beginSelectionMutation();

    try {
        const isChoice = typeof localChoice.parentId === 'undefined';
        const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;
        const tmpAdd = () => {
            if (options.isForced && !options.isAllowDeselect && !options.fromTemp) {
                addTempActivationRequest(localChoice.id, 1, options.isAllowDeselect);
            }
        }
        const selectable = checkSelectable(localChoice, localRow);

        if (!selectable) {
            tmpAdd();
            return;
        }

        let origRow = localRow;
        if (localRow.isResultRow) {
            const cMap = choiceMap.get(localChoice.id);

            if (typeof cMap !== 'undefined') {
                origRow = cMap.row;
            }
        }
        let allowedNum = origRow.allowedChoices;

        if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
            for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
                if (localChoice.idOfAllowChoice[i] === localRow.id) {
                    allowedNum += localChoice.numbAddToAllowChoice;
                    break;
                }
            }
        }

        if (!isChoice) {
            const cMap = choiceMap.get(localChoice.parentId);

            if (typeof cMap !== 'undefined') {
                const pChoice = cMap.choice;
                const pRow = cMap.row;

                if (!pChoice.isActive) {
                    const newOptions = {...options};
                    if (pChoice.isSelectableMultiple) {
                        await selectedOneMore(pChoice, pRow, newOptions, signal);
                    } else {
                        newOptions.fromAddon = true;
                        await selectObject(pChoice, pRow, newOptions, signal);
                    }
                    if (!pChoice.isActive) {
                        tmpAdd();
                        return;
                    }
                }
            }
        }

        if (!localChoice.isActive && countCheck && allowedNum > 0 && origRow.currentChoices >= allowedNum) {
            const newOptions = {...options};
            newOptions.isOverDlg = true;
            newOptions.isOverImg = true;

            for (const [id] of activatedMap) {
                const cMap = choiceMap.get(id);

                if (typeof cMap !== 'undefined') {
                    const aRow = cMap.row;
                    if (aRow.id !== origRow.id) continue;

                    const aChoice = cMap.choice;

                    if (typeof aChoice.parentId === 'undefined' ? !aChoice.isCountDisabled : aChoice.countAsChoice) {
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

        if (selectable) {
            const pointCheck = checkPoints(localChoice, true);
            if (pointCheck) {
                const selectProcess = async () => {
                    playSfxOnSelect(localChoice);
                    const tmpScores = new SvelteMap<string, number>();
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
                        if (options.isForced && !options.isAllowDeselect) {
                            if (localChoice.numMultipleTimesMinus < localChoice.numMultipleTimesPluss) {
                                localChoice.numMultipleTimesMinus += 1;
                            }
                        }
                    }

                    if (!wasActive) setVariables(localChoice, true);

                    if (isPos) selectDiscountOther(localChoice);

                    await selectCalculateScore(localChoice, tmpScores, {isMultiple: true, isPos: isPos, selNum: selNum});

                    addAllowedChoice(localChoice, options, ADD);

                    if (isPos) {
                        if (localChoice.duplicateRow) {
                            if (typeof localChoice.duplicateRowId !== 'undefined' && typeof localChoice.duplicateRowPlace !== 'undefined') {
                                duplicateRow(localChoice, origRow);
                            }
                        }

                        await selectActivateOther(localChoice, options);

                        await selectDeactivateOther(localChoice, options);
                    }

                    await deselectMissingReq(localChoice.id, options);

                    if (!wasActive) {
                        selectEffectProc(localChoice);

                        selectHideContent(localChoice);

                        selectScroll(localChoice, options);

                        if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
                            const word = wordMap.get(localChoice.idOfTheTextfieldWord);
                            if (typeof word !== 'undefined') {
                                word.replaceText = localChoice.wordChangeSelect || '';
                            }
                        }

                        if (localChoice.isImageUpload) {
                            localChoice.defaultImage = localChoice.image;
                            imgDialog.currentDialog = 'appImageUpload';
                            imgDialog.data = localChoice;
                            imgDialog.imgProp = 'image';
                        }

                        if (localChoice.backpackBtnRequirement) {
                            app.btnBackpackIsOn += 1;
                        }

                        if (localChoice.showAllAddons) {
                            app.showAllAddons += 1;
                        }
                    }

                    await selectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
                    await activateTempChoices(options);

                    if (!checkRequirements(localChoice.requireds) && localChoice.isActive) {
                        await selectedOneLess(localChoice, origRow, options);
                    }

                    if (!localChoice.isActive && localChoice.deselectParent && localChoice.parentId) {
                        const pMap = choiceMap.get(localChoice.parentId);

                        if (typeof pMap !== 'undefined') {
                            const pChoice = pMap.choice;

                            if (pChoice.isActive) {
                                if (pChoice.isSelectableMultiple && pChoice.isMultipleUseVariable) {
                                    const pNum = pChoice.multipleUseVariable;
                                    for (let i = 0; i < Math.abs(pNum); i++) {
                                        if (pNum > 0) {
                                            await selectedOneLess(pChoice, origRow, options);
                                        } else {
                                            await selectedOneMore(pChoice, origRow, options);
                                        }
                                    }
                                } else {
                                    await deselectObject(pChoice, origRow, options);
                                }
                            }
                        }
                    }

                    const dSelf = deactivateSelf.get(localChoice.id);
                    if (typeof dSelf !== 'undefined') {
                        if (localChoice.isActive) {
                            for (let i = 0; i < dSelf; i++) {
                                await selectedOneLess(localChoice, localRow, options);
                            }
                        }
                        deactivateSelf.delete(localChoice.id);
                    }
                }

                if (localChoice.isMultipleUseVariable) {
                    if (typeof localChoice.multipleUseVariable === 'undefined') localChoice.multipleUseVariable = 0;
                    if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
                    if (typeof localChoice.numMultipleTimesPluss === 'undefined') localChoice.numMultipleTimesPluss = app.defaultChoiceMaxNum;

                    if (localChoice.numMultipleTimesPluss > localChoice.multipleUseVariable) {
                        if (localChoice.isSelectDelayed && typeof localChoice.selectDelayTime !== 'undefined') {
                            const ownsDelayTimer = !signal;

                            if (ownsDelayTimer && localChoice.selectDelayTimer) return;
                            if (ownsDelayTimer) localChoice.selectDelayTimer = true;
                            try {
                                await waitForSelectionDelay(localChoice.selectDelayTime, signal);
                            } catch (e) {
                                if (e instanceof DOMException && e.name === 'AbortError') {
                                    return;
                                }
                                throw e;
                            } finally {
                                if (ownsDelayTimer) delete localChoice.selectDelayTimer;
                            }
                        }

                        if (localChoice.customTextfieldIsOn && !localChoice.isActive) {
                            const result = await openWordDialog(localChoice, {isWord: true, isForced: options.isForced});

                            if (result.status === 'cancel') return;
                            if (result.status === 'accept') localChoice.wordChangeSelect = result.wordText;
                        }

                        if (localChoice.confirmIsOn) {
                            const result = await openWordDialog(localChoice, {isWord: false, isForced: options.isForced});

                            if (result.status === 'cancel') return;
                        }

                        if (options.linkedObjects.indexOf(localChoice.id) === -1) {
                            if (localChoice.isFadeTransition) {
                                if (typeof localChoice.fadeTransitionColor === 'undefined' || localChoice.fadeTransitionColor === '') {
                                    app.fadeTransitionColor = '000000FF';
                                } else {
                                    app.fadeTransitionColor = localChoice.fadeTransitionColor;
                                }

                                if (typeof localChoice.fadeInTransitionTime === 'undefined') {
                                    app.fadeTransitionTime = 0.25;
                                } else {
                                    app.fadeTransitionTime = localChoice.fadeInTransitionTime / 1000;
                                }

                                app.fadeTransitionIsOn = true;

                                try {
                                    await waitForSelectionDelay(app.fadeTransitionTime * 1000, signal);
                                } catch (e) {
                                    if (e instanceof DOMException && e.name === 'AbortError') {
                                        return;
                                    }
                                    throw e;
                                } finally {
                                    if (typeof localChoice.fadeOutTransitionTime !== 'undefined') {
                                        app.fadeTransitionTime = localChoice.fadeOutTransitionTime / 1000;
                                    }
                                    app.fadeTransitionIsOn = false;
                                }
                            }

                            if (signal?.aborted) return;

                            const before = localChoice.multipleUseVariable;

                            try {
                                await selectProcess();
                            } finally {
                                if (localChoice.multipleUseVariable > before) {
                                    onStepCompleted?.();
                                }
                            }
                        }
                        if (options.linkedObjects.indexOf(localChoice.id) === 0) {
                            options.linkedObjects.splice(0);
                        }
                    } else {
                        tmpAdd();
                    }
                } else if (typeof localChoice.multipleScoreId !== 'undefined') {
                    const point = pointTypeMap.get(localChoice.multipleScoreId);
                    if (typeof point !== 'undefined') {
                        if (typeof localChoice.numMultipleTimesPluss === 'undefined') localChoice.numMultipleTimesPluss = 0;
                        if (localChoice.numMultipleTimesPluss > point.startingSum) {
                            point.startingSum += 1;
                        }
                    }
                }
            } else {
                for (let i = 0; i < localChoice.scores.length; i++) {
                    const score = localChoice.scores[i];
                    if (score.setValue) delete score.setValue;
                }
                tmpAdd();
            }
        } else {
            tmpAdd();
        }
    } finally {
        await endSelectionMutation(options);
    }
}
export async function selectedOneLess(localChoice: Choice | SelectableAddon, localRow: Row, options: ChoiceOptions, signal?: AbortSignal) {
    if (signal?.aborted || deselectQue.has(localChoice.id)) return;
    deselectQue.add(localChoice.id);
    beginSelectionMutation();

    try {
        const isChoice = typeof localChoice.parentId === 'undefined';
        const deselectable = checkDeselectable(localChoice, localRow);
        if (!deselectable) {
            deselectQue.delete(localChoice.id);
            return;
        }

        const addonCheck = isChoice && localChoice.multipleUseVariable === 1 ? await checkAddons(localChoice as Choice, localRow, options) : true;
        if (!addonCheck) {
            deselectQue.delete(localChoice.id);
            return;
        }

        const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;
        let origRow = localRow;
        if (localRow.isResultRow) {
            const cMap = choiceMap.get(localChoice.id);

            if (typeof cMap !== 'undefined') {
                origRow = cMap.row;
            }
        }

        const deselectProcess = async () => {
            playSfxOnDeselect(localChoice);
            const tmpScores = new SvelteMap<string, number>();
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

            await deselectMissingReq(localChoice.id, options);

            addAllowedChoice(localChoice, options, SUBTRACT);

            if (selNum === 0) {
                deselectEffectProc(localChoice);

                deselectHideContent(localChoice);

                if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
                    const word = wordMap.get(localChoice.idOfTheTextfieldWord);
                    if (typeof word !== 'undefined') {
                        word.replaceText = localChoice.wordChangeDeselect || '';
                    }
                }

                if (localChoice.isImageUpload) {
                    if (typeof localChoice.defaultImage !== 'undefined') localChoice.image = localChoice.defaultImage;
                }

                if (localChoice.backpackBtnRequirement) {
                    if (typeof app.btnBackpackIsOn !== 'undefined') {
                        app.btnBackpackIsOn -= 1;
                    }
                }

                if (localChoice.showAllAddons) {
                    if (typeof app.showAllAddons !== 'undefined') {
                        app.showAllAddons -= 1;
                    }
                }
            }

            await deselectUpdateScore(localChoice, localRow, tmpScores, 0, undefined, undefined, options);
            await activateTempChoices(options);

            if (!localChoice.isActive && localChoice.parentId) {
                const pMap = choiceMap.get(localChoice.parentId);

                if (typeof pMap !== 'undefined') {
                    const pChoice = pMap.choice;

                    if (pChoice.isActive) {
                        let deselect = localChoice.deselectParent;
                        let count = 0;

                        if (pChoice.deselectWhenNoAddon) {
                            for (let i = 0; i < pChoice.addons.length; i++) {
                                const cAddon = pChoice.addons[i] as Addon;

                                if (cAddon.isActive) {
                                    count++;
                                }
                            }

                            if (count === 0) deselect = true;
                        }

                        if (deselect) {
                            const newOptions = {...options};
                            newOptions.isOverDlg = true;
                            newOptions.isOverImg = true;
                            if (pChoice.isSelectableMultiple && pChoice.isMultipleUseVariable) {
                                const pNum = pChoice.multipleUseVariable;
                                for (let i = 0; i < Math.abs(pNum); i++) {
                                    if (pNum > 0) {
                                        await selectedOneLess(pChoice, localRow, newOptions);
                                    } else {
                                        await selectedOneMore(pChoice, localRow, newOptions);
                                    }
                                }
                            } else {
                                await deselectObject(pChoice, localRow, newOptions);
                            }
                        }
                    }
                }
            }
        }

        if (localChoice.isMultipleUseVariable) {
            if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
            if (localChoice.multipleUseVariable > localChoice.numMultipleTimesMinus) {
                if (localChoice.isDeselectDelayed && typeof localChoice.deselectDelayTime !== 'undefined') {
                    if (localChoice.deselectDelayTimer) {
                        deselectQue.delete(localChoice.id);
                        return;
                    }
                    localChoice.deselectDelayTimer = true;
                    try {
                        await waitForSelectionDelay(localChoice.deselectDelayTime, signal);
                    } catch (e) {
                        if (e instanceof DOMException && e.name === 'AbortError') {
                            deselectQue.delete(localChoice.id);
                            return;
                        }
                        throw e;
                    } finally {
                        delete localChoice.deselectDelayTimer;
                    }
                }
                if (!options.isOverDlg) {
                    if (localChoice.customTextfieldIsOn && localChoice.multipleUseVariable === localChoice.numMultipleTimesMinus! + 1) {
                        const result = await openWordDialog(localChoice, {isWord: true, isDeselect: true});

                        if (result.status === 'cancel') {
                            deselectQue.delete(localChoice.id);
                            return;
                        }
                        if (result.status === 'accept' && localChoice.idOfTheTextfieldWord) {
                            localChoice.wordChangeSelect = result.wordText;
                            const word = wordMap.get(localChoice.idOfTheTextfieldWord);
                            if (typeof word !== 'undefined') {
                                word.replaceText = result.wordText;
                            }
                            deselectQue.delete(localChoice.id);
                            return;
                        }
                    }
                
                    if (localChoice.isImageUpload && localChoice.multipleUseVariable === localChoice.numMultipleTimesMinus! + 1) {
                        const result = await openImgDialog(localChoice, {isDeselect: true});

                        if (result.status !== 'deselect') {
                            deselectQue.delete(localChoice.id);
                            return;
                        }
                    }
                }

                if (options.linkedObjects.indexOf(localChoice.id) === -1) {
                    if (localChoice.isFadeTransition) {
                        if (typeof localChoice.fadeTransitionColor === 'undefined' || localChoice.fadeTransitionColor === '') {
                            app.fadeTransitionColor = '000000FF';
                        } else {
                            app.fadeTransitionColor = localChoice.fadeTransitionColor;
                        }

                        if (typeof localChoice.fadeInTransitionTime === 'undefined') {
                            app.fadeTransitionTime = 0.25;
                        } else {
                            app.fadeTransitionTime = localChoice.fadeInTransitionTime / 1000;
                        }

                        app.fadeTransitionIsOn = true;

                        try {
                            await waitForSelectionDelay(app.fadeTransitionTime * 1000, signal);
                        } catch (e) {
                            if (e instanceof DOMException && e.name === 'AbortError') {
                                deselectQue.delete(localChoice.id);
                                return;
                            }
                            throw e;
                        } finally {
                            if (typeof localChoice.fadeOutTransitionTime !== 'undefined') {
                                app.fadeTransitionTime = localChoice.fadeOutTransitionTime / 1000;
                            }
                            app.fadeTransitionIsOn = false;   
                        }
                    }
                    if (signal?.aborted) return;
                    await deselectProcess();
                }
                if (options.linkedObjects.indexOf(localChoice.id) === 0) {
                    options.linkedObjects.splice(0);
                }
            }
        } else if (typeof localChoice.multipleScoreId !== 'undefined') {
            const point = pointTypeMap.get(localChoice.multipleScoreId);
            if (typeof point !== 'undefined') {
                if (typeof localChoice.numMultipleTimesMinus === 'undefined') localChoice.numMultipleTimesMinus = 0;
                if (point.startingSum > localChoice.numMultipleTimesMinus) {
                    point.startingSum -= 1;
                }
            }
        }
    } finally {
        deselectQue.delete(localChoice.id);
        await endSelectionMutation(options);
    }
}
async function updateScores(localChoice: Choice | SelectableAddon, localRow: Row, tmpScores: TempScore, count: number, changedScores = new Set<string>()) {
    const activated = Array.from(activatedMap.keys());

    for (let i = 0; i < activated.length; i++) {
        const id = activated[i];
        const cMap = choiceMap.get(id);
        if (typeof cMap === 'undefined') continue;

        const aRow = cMap.row;
        const aChoice = cMap.choice;
        const thisTmpScores = new SvelteMap<string, number>();
        const addSet = new Set<Choice | SelectableAddon>();
        const removeSet = new Set<Choice | SelectableAddon>();
        let isChanged = false;
        if (localChoice.useDiscountCount && !localChoice.appliedDisChoices) localChoice.appliedDisChoices = [];
        for (let j = 0; j < aChoice.scores.length; j++) {
            const aScore = aChoice.scores[j];
            if (aScore.isNotRecalculateSelf && localChoice.id === id) continue;
            if (aScore.isNotRecalculatable && localChoice.id !== id) continue;

            const point = pointTypeMap.get(aScore.id);
            if (typeof point === 'undefined') continue;

            const isActive = aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable ? true : aScore.isActive;

            if (aScore.appliedDiscount && aScore.isChangeDiscount && isActive && typeof aScore.tmpDisScore !== 'undefined' && localChoice.id !== aChoice.id) {
                const mul = aChoice.multipleUseVariable;

                if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                    let isChangedMul = false;
                    let totalScore = 0;
                    for (let k = mul - 1; k >= 0; k--) {
                        if (aChoice.isActive && aScore.isActiveMul && aScore.isActiveMul[k]) {
                            let tmpScore = aScore.multiplyByTimes ? aScore.tmpDisScore * (k + 1) : aScore.tmpDisScore;
                            point.startingSum += tmpScore;
                            totalScore += tmpScore;
                            isChangedMul = true;
                        }
                    }

                    if (isChangedMul) {
                        isChanged = true;
                    }

                    thisTmpScores.set(aScore.id, totalScore);
                } else if (!aChoice.isSelectableMultiple) {
                    point.startingSum += aScore.tmpDisScore;
                    thisTmpScores.set(aScore.id, aScore.tmpDisScore);
                    isChanged = true;
                }

                if (isChanged) {
                    if (aScore.appliedDiscount && typeof aScore.discounts !== 'undefined') {
                        for (let k = 0; k < aScore.discounts.length; k++) {
                            const dc = aScore.discounts[k];

                            if (dc.state === ACTIVE && dc.count !== DISABLED) {
                                const cMap = choiceMap.get(dc.id);

                                if (typeof cMap !== 'undefined') {
                                    const dChoice = cMap.choice;

                                    addSet.add(dChoice);
                                }
                            }
                        }
                    }
                }
            }
            delete aScore.isChangeDiscount;
            delete aScore.tmpDisScore;

            if (!aChoice.isActive) break;

            let isChangedExp = false;
            let expVal = aScore.value;
            if (aScore.useExpression) {
                const oldVal = aScore.value;
                
                setScoreValue(point, aScore, aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable, aChoice.multipleUseVariable);
                if (oldVal !== aScore.value) {
                    expVal = oldVal - aScore.value;
                    if (!isChangedExp) {
                        isChangedExp = true;
                    }
                }
            }
            if (!changedScores.has(aScore.idx)) {
                const hasScore = localChoice && localChoice.scores.length > 0;
                const scoreLeng = localChoice && localChoice.scores.length || 1;
                for (let k = 0; k < scoreLeng; k++) {
                    if (!aChoice.isActive) break;
                    
                    const lScore = hasScore ? localChoice.scores[k] : null;
                    const tmpScore = lScore ? (tmpScores.get(lScore.id) || 0) : 0;
                    const lPoint = lScore ? pointTypeMap.get(lScore.id) : null;
                    if (hasScore && !lPoint) continue;
                    
                    const afterSelected = checkRequirements(aScore.requireds);
                    const tmpActivated = new SvelteMap<string, ActivatedMap>([...activatedMap].map(([key, value]) => [key, {...value}]));
                    if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                        if (localChoice.multipleUseVariable === 0) {
                            tmpActivated.delete(localChoice.id);
                            localRow.currentChoices += 1;
                        } else {
                            tmpActivated.set(localChoice.id, {multiple: localChoice.multipleUseVariable + 1});
                            if (localChoice.multipleUseVariable === 1) {
                                localRow.currentChoices -= 1;
                            }
                        }
                    } else {
                        tmpActivated.delete(localChoice.id);
                        localRow.currentChoices -= 1;
                    }
                    if (lPoint) lPoint.startingSum += tmpScore;
                    const beforeSelected = checkRequirements(aScore.requireds, tmpActivated);
                    if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                        if (localChoice.multipleUseVariable === 0) {
                            localRow.currentChoices -= 1;
                        } else if (localChoice.multipleUseVariable === 1) {
                            localRow.currentChoices += 1;
                        }
                    } else {
                        localRow.currentChoices += 1;
                    }
                    if (lPoint) lPoint.startingSum -= tmpScore;
                    if (beforeSelected === afterSelected) continue;

                    if (!aScore.setValue) setScoreValue(point, aScore, aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable, aChoice.multipleUseVariable);
                    let scoreVal = aScore.discountIsOn && typeof aScore.discountScore !== 'undefined' && aScore.appliedDiscount ? aScore.discountScore : aScore.value;
                    scoreVal = point.allowFloat ? scoreVal : Math.floor(scoreVal);
                    if (beforeSelected) {
                        if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                            const mul = aChoice.multipleUseVariable;
                            
                            for (let l = mul - 1; l >= 0; l--) {
                                if (typeof aScore.isActiveMul === 'undefined') break;
                                if (!aScore.isActiveMul[l]) continue;
                                if (localChoice.id === aChoice.id && l < mul - 1) break;

                                const sValue = aScore.multiplyByTimes ? scoreVal * (l + 1) : scoreVal;
                                point.startingSum += sValue;
                                thisTmpScores.set(aScore.id, sValue);
                                aScore.isActiveMul[l] = false;
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (aScore.isActive) {
                                point.startingSum += scoreVal;
                                thisTmpScores.set(aScore.id, scoreVal);
                                delete aScore.isActive;
                            }
                        }
                        if (aScore.setValue) delete aScore.setValue;
                        if (aScore.appliedDiscount && typeof aScore.discounts !== 'undefined') {
                            for (let k = 0; k < aScore.discounts.length; k++) {
                                const dc = aScore.discounts[k];

                                if (dc.state === ACTIVE && dc.count !== DISABLED) {
                                    const cMap = choiceMap.get(dc.id);

                                    if (typeof cMap !== 'undefined') {
                                        const dChoice = cMap.choice;

                                        if (!addSet.has(dChoice)) {
                                            removeSet.add(dChoice);
                                        }
                                    }
                                }
                            }
                        }
                    } else {
                        if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                            const mul = aChoice.multipleUseVariable;
                            if (typeof aScore.isActiveMul === 'undefined') aScore.isActiveMul = [];
                            for (let l = mul - 1; l >= 0; l--) {
                                if (aScore.isActiveMul[l]) continue;
                                if (localChoice.id === aChoice.id && l < mul - 1) break;

                                const sValue = aScore.multiplyByTimes ? scoreVal * (l + 1) : scoreVal;
                                point.startingSum -= sValue;
                                thisTmpScores.set(aScore.id, sValue);
                                aScore.isActiveMul[l] = true;
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (!aScore.isActive) {
                                point.startingSum -= scoreVal;
                                thisTmpScores.set(aScore.id, scoreVal);
                                aScore.isActive = true;
                            }
                        }
                        if (aScore.appliedDiscount && typeof aScore.discounts !== 'undefined') {
                            for (let k = 0; k < aScore.discounts.length; k++) {
                                const dc = aScore.discounts[k];

                                if (dc.state === ACTIVE && dc.count !== DISABLED) {
                                    const cMap = choiceMap.get(dc.id);

                                    if (typeof cMap !== 'undefined') {
                                        const dChoice = cMap.choice;

                                        addSet.add(dChoice);
                                    }
                                }
                            }
                        }
                    }
                    if (!isChanged) {
                        isChanged = true;
                    }
                    changedScores.add(aScore.idx);
                }
            }
            if (isChangedExp && !isChanged) {
                if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                    const mul = aChoice.multipleUseVariable;

                    for (let l = mul - 1; l >= 0; l--) {
                        if (typeof aScore.isActiveMul !== 'undefined' && aScore.isActiveMul[l]) {
                            const sValue = aScore.multiplyByTimes ? expVal * (l + 1) : expVal;
                            point.startingSum += sValue;
                            thisTmpScores.set(aScore.id, sValue);
                            isChanged = true;
                        }
                    }
                } else if (!aChoice.isSelectableMultiple) {
                    if (aScore.isActive) {
                        point.startingSum += expVal;
                        thisTmpScores.set(aScore.id, expVal);
                        isChanged = true;
                    }
                }
            }
        }
        if (removeSet.size > 0) {
            const arr = Array.from(removeSet);

            for (let i = 0; i < arr.length; i++) {
                const dChoice = arr[i];

                if (!addSet.has(dChoice)) await updateCount(aChoice, dChoice);
            }
        }
        if (addSet.size > 0) {
            const arr = Array.from(addSet);

            for (let i = 0; i < arr.length; i++) {
                const dChoice = arr[i];

                if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && dChoice.countPerSelection && typeof dChoice.discountCount !== 'undefined') {
                    for (let j = 0; j < Math.min(aChoice.multipleUseVariable, dChoice.discountCount); j++) {
                        await addCount(aChoice, dChoice);
                    }
                } else {
                    await addCount(aChoice, dChoice);
                }
            }
        }
        if (isChanged) await updateScores(aChoice, aRow, thisTmpScores, ++count, changedScores);
    }
}
async function selectObjectL(str: string, activatedIds: Set<string>) {
    let cStr = str.split('/IMG#');
    const strImg = cStr.length > 1 ? cStr[1].replace(/\/CHAR#/g, ',') : '';
    cStr = cStr[0].split('/WORD#');
    const strWord = cStr.length > 1 ? cStr[1].replace(/\/CHAR#/g, ',') : '';
    cStr = cStr[0].split('/RND#');
    const strRnd = cStr.length > 1 ? cStr[1].split('/AND#') : '';
    cStr = cStr[0].split('/RS#');
    const strRS = cStr.length > 1 ? cStr[1] : '';
    const strId = cStr[0];
    const cMap = choiceMap.get(strId);
    if (typeof cMap === 'undefined') return;

    const localRow = cMap.row;
    const localChoice = cMap.choice;
    const strRSMap = new Map<number, number>();
    const isChoice = typeof localChoice.parentId === 'undefined';
    const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;

    if (strRS) {
        const rStr = strRS.split('/AND#');
        for (let i = 0; i < rStr.length; i++) {
            const sStr = rStr[i].split(':');
            const index = Number(sStr[0]);
            const value = Number(sStr[1]);

            if (!Number.isNaN(index)) {
                strRSMap.set(index, Number.isNaN(value) ? 0 : value);
            }
        }
    }

    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point !== 'undefined' && !score.setValue){
            if (strRSMap.size > 0 && strRSMap.has(i)) {
                score.value = strRSMap.get(i)!;
                score.setValue = true;
            } else {
                setScoreValue(point, score);
            }
        }
    }

    const tmpScores = new SvelteMap<string, number>();

    localChoice.isActive = true;
    activatedMap.set(localChoice.id, {multiple: 0});
    if (countCheck) localRow.currentChoices += 1;
    selectDiscountOther(localChoice);

    await selectCalculateScore(localChoice, tmpScores, {isMultiple: false, isPos: false, selNum: DISABLED});

    if (localChoice.duplicateRow) {
        if (typeof localChoice.duplicateRowId !== 'undefined' && typeof localChoice.duplicateRowPlace !== 'undefined') {
            duplicateRow(localChoice, localRow);
        }
    }

    if (localChoice.isAutoActive) {
        localChoice.forcedActivated = true;
    }
    
    if (localChoice.activateOtherChoice && typeof localChoice.activateThisChoice !== 'undefined') {
        if (localChoice.isActivateRandom && typeof localChoice.numActivateRandom !== 'undefined') {
            if (strRnd === '') {
                let rList = localChoice.activateThisChoice.split(',').filter(item => activatedIds.has(item.split('/ON#')[0]));
                const rNum = localChoice.numActivateRandom > rList.length ? rList.length : localChoice.numActivateRandom;
                let tmpSet = new Set<string>();

                for (let i = 0; i < rList.length; i++) {
                    const cMap = choiceMap.get(rList[i]);

                    if (typeof cMap !== 'undefined') {
                        const rChoice = cMap.choice;

                        if (!checkRequirements(rChoice.requireds)) {
                            const tmp = rList[i];

                            rList.splice(i, 1);
                            rList.push(tmp);
                        }
                    }
                }

                for (let i = rList.length - 1; i >= 0; i--) {
                    tmpSet.add(rList[i]);
                }

                rList = [...tmpSet].reverse();
                localChoice.activatedRandom = rList.slice(0, rNum);

                for (let i = 0; i < rNum; i++) {
                    const rId = localChoice.activatedRandom[i].split('/ON#');
                    const cMap = choiceMap.get(rId[0]);

                    if (typeof cMap !== 'undefined') {
                        const rChoice = cMap.choice;

                        if (!localChoice.isAllowDeselect) {
                            if (rChoice.isSelectableMultiple && rChoice.isMultipleUseVariable) {
                                const tmpNum = parseInt(rId[1]);
                                for (let j = 0; j < Math.abs(tmpNum); j++) {
                                    if (tmpNum > 0 && typeof rChoice.numMultipleTimesMinus !== 'undefined') {
                                        rChoice.numMultipleTimesMinus++;
                                    } else if (tmpNum < 0 && typeof rChoice.numMultipleTimesPluss !== 'undefined') {
                                        rChoice.numMultipleTimesPluss--;
                                    }
                                }
                            }
                            rChoice.forcedActivated = true;
                        }
                        if (typeof rChoice.activatedFrom === 'undefined') rChoice.activatedFrom = 0;
                        rChoice.activatedFrom += 1;
                    }
                }
            } else {
                let rList = strRnd.filter(item => activatedIds.has(item.split('/RON#')[0]));

                localChoice.activatedRandom = rList;

                for (let i = 0; i < rList.length; i++) {
                    const rId = localChoice.activatedRandom[i].split('/RON#');
                    const cMap = choiceMap.get(rId[0]);
                    
                    if (typeof cMap !== 'undefined') {
                        const rChoice = cMap.choice;

                        if (!localChoice.isAllowDeselect) {
                            if (rChoice.isSelectableMultiple && rChoice.isMultipleUseVariable) {
                                const tmpNum = parseInt(rId[1]);
                                for (let j = 0; j < Math.abs(tmpNum); j++) {
                                    if (tmpNum > 0 && typeof rChoice.numMultipleTimesMinus !== 'undefined') {
                                        rChoice.numMultipleTimesMinus++;
                                    } else if (tmpNum < 0 && typeof rChoice.numMultipleTimesPluss !== 'undefined') {
                                        rChoice.numMultipleTimesPluss--;
                                    }
                                }
                            }
                            rChoice.forcedActivated = true;
                        }
                        if (typeof rChoice.activatedFrom === 'undefined') rChoice.activatedFrom = 0;
                        rChoice.activatedFrom += 1;
                    }
                }
            }
        } else {
            const list = localChoice.activateThisChoice.split(',');
            const aList = list.filter(item => activatedIds.has(item.split('/ON#')[0]));
            const nList = list.filter(item => !activatedIds.has(item.split('/ON#')[0]));
            for (let i = 0; i < aList.length; i++) {
                const item = aList[i].split('/ON#');
                const forceNum = item.length > 1 ? parseInt(item[1]) : 0;
                const cMap = choiceMap.get(item[0]);
                if (typeof cMap !== 'undefined') {
                    const fChoice = cMap.choice;
                    if (!localChoice.isAllowDeselect) {
                        if (fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable) {
                            if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                                for (let j = 0; j < Math.abs(localChoice.multipleUseVariable); j++) {
                                    for (let k = 0; k < Math.abs(forceNum); k++) {
                                        if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                            fChoice.numMultipleTimesMinus++;
                                        } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                            fChoice.numMultipleTimesPluss--;
                                        }
                                    }
                                }
                            } else {
                                for (let j = 0; j < Math.abs(forceNum); j++) {
                                    if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                        fChoice.numMultipleTimesMinus++;
                                    } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                        fChoice.numMultipleTimesPluss--;
                                    }
                                }
                            }
                        }
                        fChoice.forcedActivated = true;
                    }
                    if (typeof fChoice.activatedFrom === 'undefined') fChoice.activatedFrom = 0;
                    fChoice.activatedFrom += 1;
                } else {
                    const groupData = groupMap.get(item[0]);
                    if (typeof groupData !== 'undefined') {
                        const groupEle = groupData.elements;
                        for (let j = 0; j < groupEle.length; j++) {
                            const cMap = choiceMap.get(groupEle[j]);
                            if (typeof cMap !== 'undefined') {
                                const fChoice = cMap.choice;
                                
                                if (!localChoice.isAllowDeselect) {
                                    if (fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable) {
                                        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                                            for (let k = 0; k < Math.abs(localChoice.multipleUseVariable); k++) {
                                                for (let l = 0; l < Math.abs(forceNum); l++) {
                                                    if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                                        fChoice.numMultipleTimesMinus++;
                                                    } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                                        fChoice.numMultipleTimesPluss--;
                                                    }
                                                }
                                            }
                                        } else {
                                            for (let k = 0; k < Math.abs(forceNum); k++) {
                                                if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                                    fChoice.numMultipleTimesMinus++;
                                                } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                                    fChoice.numMultipleTimesPluss--;
                                                }
                                            }
                                        }
                                    }
                                    fChoice.forcedActivated = true;
                                }
                                if (typeof fChoice.activatedFrom === 'undefined') fChoice.activatedFrom = 0;
                                fChoice.activatedFrom += 1;
                            }
                        }
                    }
                }
            }

            if (!localChoice.isAllowDeselect) {
                for (let i = 0; i < nList.length; i++) {
                    const item = nList[i].split('/ON#');
                    const forceNum = item.length > 1 ? parseInt(item[1]) : 0;
                    const cMap = choiceMap.get(item[0]);
                    if (typeof cMap !== 'undefined') {
                        const fChoice = cMap.choice;
                        const tmpAct = tmpActivatedMap.get(fChoice.id);

                        if (typeof tmpAct !== 'undefined' && typeof tmpAct.activatedFrom !== 'undefined') {
                            tmpAct.activatedFrom += 1;
                        } else {
                            tmpActivatedMap.set(fChoice.id, {multiple: forceNum, isAllowDeselect: localChoice.isAllowDeselect || false, activatedFrom: 1});
                        }
                    }
                }
            }
        }
    }

    selectModifyPoint(localChoice);

    selectEffectProc(localChoice, true);

    selectHideContent(localChoice);

    if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
        for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
            const aRow = rowMap.get(localChoice.idOfAllowChoice[i]);
            if (typeof aRow !== 'undefined') {
                aRow.allowedChoices += localChoice.numbAddToAllowChoice;
            }
        }
    }

    if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
        const word = wordMap.get(localChoice.idOfTheTextfieldWord);
        if (typeof word !== 'undefined') {
            if (localChoice.customTextfieldIsOn) {
                word.replaceText = strWord;
                localChoice.wordChangeSelect = strWord;
            } else {
                word.replaceText = localChoice.wordChangeSelect || '';
            }
        }
    }

    if (localChoice.isImageUpload) {
        localChoice.defaultImage = localChoice.image;
        localChoice.image = strImg;
    }

    if (localChoice.backpackBtnRequirement) {
        if (typeof app.btnBackpackIsOn === 'undefined') app.btnBackpackIsOn = 0;
        app.btnBackpackIsOn += 1;
    }

    if (localChoice.showAllAddons) {
        if (typeof app.showAllAddons === 'undefined') app.showAllAddons = 0;
        app.showAllAddons += 1;
    }

    if (tmpActivatedMap.has(localChoice.id)) {
        tmpActivatedMap.delete(localChoice.id);
    }

    await updateScores(localChoice, localRow, tmpScores, 0);
}
async function selectedOneMoreL(str: string, activatedIds: Set<string>) {
    let cStr = str.split('/IMG#');
    const strImg = cStr.length > 1 ? cStr[1].replace(/\/CHAR#/g, ',') : '';
    cStr = cStr[0].split('/WORD#');
    const strWord = cStr.length > 1 ? cStr[1].replace(/\/CHAR#/g, ',') : '';
    cStr = cStr[0].split('/RND#');
    const strRnd = cStr.length > 1 ? cStr[1].split('/AND#') : '';
    cStr = cStr[0].split('/RS#');
    const strRS = cStr.length > 1 ? cStr[1] : '';
    const strId = cStr[0].split('/ON#');
    const cMap = choiceMap.get(strId[0]);
    if (typeof cMap === 'undefined') return;

    const localChoice = cMap.choice;
    const localRow = cMap.row;
    const strRSMap = new Map<number, number>();
    const isChoice = typeof localChoice.parentId === 'undefined';
    const countCheck = isChoice ? !localChoice.isCountDisabled : localChoice.countAsChoice;

    if (strRS) {
        const rStr = strRS.split('/AND#');
        for (let i = 0; i < rStr.length; i++) {
            const sStr = rStr[i].split(':');
            const index = Number(sStr[0]);
            const value = Number(sStr[1]);

            if (!Number.isNaN(index)) {
                strRSMap.set(index, Number.isNaN(value) ? 0 : value);
            }
        }
    }

    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point !== 'undefined' && !score.setValue){
            if (strRSMap.size > 0 && strRSMap.has(i)) {
                score.value = strRSMap.get(i)!;
                score.setValue = true;
            } else {
                setScoreValue(point, score, true, localChoice.multipleUseVariable);
            }
        }
    }

    const tmpScores = new SvelteMap<string, number>();
    const wasActive = localChoice.isActive;
    const isPos = localChoice.multipleUseVariable >= 0;
    const selNum = Math.abs(localChoice.multipleUseVariable);

    if (!localChoice.isActive) {
        localChoice.isActive = true;
        if (countCheck) localRow.currentChoices += 1;
    }
    localChoice.multipleUseVariable++;
    activatedMap.set(localChoice.id, {multiple: localChoice.multipleUseVariable});
    if (isPos) {
        selectDiscountOther(localChoice);
    }

    await selectCalculateScore(localChoice, tmpScores, {isMultiple: true, isPos: isPos, selNum: selNum});

    if (isPos) {
        if (localChoice.duplicateRow) {
            if (typeof localChoice.duplicateRowId !== 'undefined' && typeof localChoice.duplicateRowPlace !== 'undefined') {
                duplicateRow(localChoice, localRow);
            }
        }
        
        if (localChoice.activateOtherChoice && typeof localChoice.activateThisChoice !== 'undefined') {
            if (localChoice.isActivateRandom && typeof localChoice.numActivateRandom !== 'undefined') {
                if (typeof localChoice.activatedRandomMul === 'undefined') localChoice.activatedRandomMul = [];
                if (strRnd === '') {
                    if (localChoice.multipleUseVariable === 1) {
                        let rList = localChoice.activateThisChoice.split(',').filter(item => activatedIds.has(item.split('/ON#')[0]));
                        let tmpSet = new Set<string>();

                        for (let i = 0; i < rList.length; i++) {
                            const cMap = choiceMap.get(rList[i]);
    
                            if (typeof cMap !== 'undefined') {
                                const rChoice = cMap.choice;
    
                                if (!checkRequirements(rChoice.requireds)) {
                                    const tmp = rList[i];
    
                                    rList.splice(i, 1);
                                    rList.push(tmp);
                                }
                            }
                        }
    
                        for (let i = rList.length - 1; i >= 0; i--) {
                            tmpSet.add(rList[i]);
                        }
    
                        rList = [...tmpSet].reverse();
                        let tmpNum = 0;
                        const nList = [];
    
                        for (let i = 0; i < localChoice.numActivateRandom; i++) {
                            nList[i] = rList.length / (localChoice.numActivateRandom * (i + 1)) < 1 ? rList.length % (localChoice.numActivateRandom * (i + 1)) : localChoice.numActivateRandom;
                            localChoice.activatedRandomMul.push(rList.slice(tmpNum, nList[i] + tmpNum));

                            for (let j = 0; j < nList[i] - tmpNum; j++) {
                                const rStr = localChoice.activatedRandomMul[i][j].split('/ON#');
                                const tNum = rStr.length > 1 ? parseInt(rStr[1]) : 0;
                                const cMap = choiceMap.get(rStr[0]);

                                if (typeof cMap !== 'undefined') {
                                    const rChoice = cMap.choice;

                                    if (!localChoice.isAllowDeselect) {
                                        if (rChoice.isSelectableMultiple && rChoice.isMultipleUseVariable) {
                                            for (let k = 0; k < Math.abs(tNum); k++) {
                                                if (tNum > 0 && typeof rChoice.numMultipleTimesMinus !== 'undefined') {
                                                    rChoice.numMultipleTimesMinus++;
                                                } else if (tNum < 0 && typeof rChoice.numMultipleTimesPluss !== 'undefined') {
                                                    rChoice.numMultipleTimesPluss--;
                                                }
                                            }
                                        }
                                        rChoice.forcedActivated = true;
                                    }
                                    if (typeof rChoice.activatedFrom === 'undefined') rChoice.activatedFrom = 0;
                                    rChoice.activatedFrom += 1;
                                }
                            }
                            tmpNum += nList[i];
                        }
                    }
                } else {
                    const tmpNum = (localChoice.multipleUseVariable - 1) * localChoice.numActivateRandom;
                    const tmpList = strRnd.splice(tmpNum, tmpNum + localChoice.numActivateRandom);

                    localChoice.activatedRandomMul.push(tmpList);

                    for (let i = 0; i < localChoice.activatedRandomMul[localChoice.multipleUseVariable - 1].length; i++) {
                        const rStr = localChoice.activatedRandomMul[localChoice.multipleUseVariable - 1][i].split('/RON#');
                        const tNum = rStr.length > 1 ? parseInt(rStr[1]) : 0;
                        const cMap = choiceMap.get(rStr[0]);
                        
                        if (typeof cMap !== 'undefined') {
                            const rChoice = cMap.choice;

                            if (!localChoice.isAllowDeselect && activatedIds.has(rChoice.id)) {
                                if (rChoice.isSelectableMultiple && rChoice.isMultipleUseVariable) {
                                    for (let j = 0; j < Math.abs(tNum); j++) {
                                        if (tNum > 0 && typeof rChoice.numMultipleTimesMinus !== 'undefined') {
                                            rChoice.numMultipleTimesMinus++;
                                        } else if (tNum < 0 && typeof rChoice.numMultipleTimesPluss !== 'undefined') {
                                            rChoice.numMultipleTimesPluss--;
                                        }
                                    }
                                }
                                rChoice.forcedActivated = true;
                            }
                            if (typeof rChoice.activatedFrom === 'undefined') rChoice.activatedFrom = 0;
                            rChoice.activatedFrom += 1;
                        }
                    }
                }
            } else {
                const list = localChoice.activateThisChoice.split(',');
                const aList = list.filter(item => activatedIds.has(item.split('/ON#')[0]));
                const nList = list.filter(item => !activatedIds.has(item.split('/ON#')[0]));
                for (let i = 0; i < aList.length; i++) {
                    const item = aList[i].split('/ON#');
                    const forceNum = item.length > 1 ? parseInt(item[1]) : 0;
                    const cMap = choiceMap.get(item[0]);
                    if (typeof cMap !== 'undefined') {
                        const fChoice = cMap.choice;
                        
                        if (!localChoice.isAllowDeselect) {
                            if (fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable) {
                                if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                                    for (let j = 0; j < Math.abs(localChoice.multipleUseVariable); j++) {
                                        for (let k = 0; k < Math.abs(forceNum); k++) {
                                            if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                                fChoice.numMultipleTimesMinus++;
                                            } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                                fChoice.numMultipleTimesPluss--;
                                            }
                                        }
                                    }
                                } else {
                                    for (let j = 0; j < Math.abs(forceNum); j++) {
                                        if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                            fChoice.numMultipleTimesMinus++;
                                        } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                            fChoice.numMultipleTimesPluss--;
                                        }
                                    }
                                }
                            }
                            fChoice.forcedActivated = true;
                        }
                        if (typeof fChoice.activatedFrom === 'undefined') fChoice.activatedFrom = 0;
                        fChoice.activatedFrom += 1;
                    } else {
                        const groupData = groupMap.get(item[0]);
                        if (typeof groupData !== 'undefined') {
                            const groupEle = groupData.elements;
                            for (let j = 0; j < groupEle.length; j++) {
                                const cMap = choiceMap.get(groupEle[j]);
                                if (typeof cMap !== 'undefined') {
                                    const fChoice = cMap.choice;
                                    
                                    if (!localChoice.isAllowDeselect) {
                                        if (fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable) {
                                            if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                                                for (let k = 0; k < Math.abs(localChoice.multipleUseVariable); k++) {
                                                    for (let l = 0; l < Math.abs(forceNum); l++) {
                                                        if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                                            fChoice.numMultipleTimesMinus++;
                                                        } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                                            fChoice.numMultipleTimesPluss--;
                                                        }
                                                    }
                                                }
                                            } else {
                                                for (let k = 0; k < Math.abs(forceNum); k++) {
                                                    if (forceNum > 0 && typeof fChoice.numMultipleTimesMinus !== 'undefined') {
                                                        fChoice.numMultipleTimesMinus++;
                                                    } else if (forceNum < 0 && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                                                        fChoice.numMultipleTimesPluss--;
                                                    }
                                                }
                                            }
                                        }
                                        fChoice.forcedActivated = true;
                                    }
                                    if (typeof fChoice.activatedFrom === 'undefined') fChoice.activatedFrom = 0;
                                    fChoice.activatedFrom += 1;
                                }
                            }
                        }
                    }
                }

                if (!localChoice.isAllowDeselect) {
                    for (let i = 0; i < nList.length; i++) {
                        const item = nList[i].split('/ON#');
                        const forceNum = item.length > 1 ? parseInt(item[1]) : 0;
                        const cMap = choiceMap.get(item[0]);
                        if (typeof cMap !== 'undefined') {
                            const fChoice = cMap.choice;
                            const tmpAct = tmpActivatedMap.get(fChoice.id);

                            if (typeof tmpAct !== 'undefined' && typeof tmpAct.activatedFrom !== 'undefined') {
                                tmpAct.activatedFrom += 1;
                            } else {
                                tmpActivatedMap.set(fChoice.id, {multiple: forceNum, isAllowDeselect: localChoice.isAllowDeselect || false, activatedFrom: 1});
                            }
                        }
                    }
                }
            }
        }
    }

    if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
        for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
            const aRow = rowMap.get(localChoice.idOfAllowChoice[i]);
            if (typeof aRow !== 'undefined') {
                aRow.allowedChoices += localChoice.numbAddToAllowChoice;
            }
        }
    }

    if (!wasActive) {
        setVariables(localChoice, true);

        selectEffectProc(localChoice, true);

        selectHideContent(localChoice);

        if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
            const word = wordMap.get(localChoice.idOfTheTextfieldWord);
            if (typeof word !== 'undefined') {
                if (localChoice.customTextfieldIsOn) {
                    word.replaceText = strWord;
                    localChoice.wordChangeSelect = strWord;
                } else {
                    word.replaceText = localChoice.wordChangeSelect || '';
                }
            }
        }

        if (localChoice.isImageUpload) {
            localChoice.defaultImage = localChoice.image;
            localChoice.image = strImg;
        }

        if (localChoice.backpackBtnRequirement) {
            app.btnBackpackIsOn += 1;
        }

        if (localChoice.showAllAddons) {
            app.showAllAddons += 1;
        }
    }

    const tmpAct = tmpActivatedMap.get(localChoice.id) 
    if (typeof tmpAct !== 'undefined') {
        tmpAct.multiple -= 1;
        if (tmpAct.multiple === 0) {
            tmpActivatedMap.delete(localChoice.id);
        }
    }

    await updateScores(localChoice, localRow, tmpScores, 0);
}
async function selectedOneLessL(localChoice: Choice | SelectableAddon, localRow: Row) {
    const tmpScores = new SvelteMap<string, number>();
    const selNum = Math.abs(localChoice.multipleUseVariable - 1);

    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        if (typeof score.isActiveMulMinus === 'undefined') score.isActiveMulMinus = [];
        if (checkRequirements(score.requireds) && !score.isActiveMulMinus[selNum]) {
            const point = pointTypeMap.get(score.id);
            if (typeof point !== 'undefined') {
                let val = score.discountIsOn && typeof score.discountScore !== 'undefined' ? score.discountScore : score.value;
                val = point.allowFloat ? val : Math.floor(val);
                if (score.multiplyByTimes) {
                    val = val * (Math.abs(selNum));
                }
                point.startingSum += val;
                let tmpScore = tmpScores.get(score.id);
                if (typeof tmpScore !== 'undefined') {
                    tmpScores.set(score.id, -val + tmpScore);
                } else {
                    tmpScores.set(score.id, -val);
                }
                score.isActiveMulMinus[selNum] = true;
            }
        }
    }

    localChoice.multipleUseVariable -= 1;

    if (localChoice.multipleUseVariable === 0) {
        localChoice.isActive = false;
        localRow.currentChoices -= 1;
        activatedMap.delete(localChoice.id);
    } else {
        if (localChoice.multipleUseVariable === -1) {
            localChoice.isActive = true;
            localRow.currentChoices += 1;
        }
        activatedMap.set(localChoice.id, {multiple: localChoice.multipleUseVariable});
    }

    if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
        for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
            const aRow = rowMap.get(localChoice.idOfAllowChoice[i]);
            if (typeof aRow !== 'undefined') {
                aRow.allowedChoices -= localChoice.numbAddToAllowChoice;
            }
        }
    }

    await updateScores(localChoice, localRow, tmpScores, 0);
}
export async function activateProc(str: string) {
    const strList = str.split(',');
    const actList = new Set(strList.map(item => item.split('/ON#')[0]));

    for (let i = 0; i < strList.length; i++) {
        const rStr = strList[i].split('/RP#');

        if (rStr.length > 1) {
            const pStr = rStr[1].split('/NUM#');
            const pNum = pStr.length > 1 ? parseInt(pStr[1]) : 0;
            const rPoint = pointTypeMap.get(pStr[0]);

            if (typeof rPoint !== 'undefined') {
                rPoint.startingSum += pNum;
            }

            activatedMap.set(rStr[0], {multiple: 0, isRowButton: true, rndPoint: pStr[0], pointNum: pNum});
        } else {
            const cStr = strList[i].split(/\/(IMG|WORD|RND|RS)#/)[0];
            const baseId = cStr.split('/ON#');
            const cMap = choiceMap.get(baseId[0]);
            let tmpNum = baseId.length > 1 ? parseInt(baseId[1]) : 0;

            if (typeof cMap !== 'undefined') {
                const aChoice = cMap.choice;

                if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable) {
                    tmpNum = tmpNum - aChoice.multipleUseVariable;
                    for (let j = 0; j < Math.abs(tmpNum); j++) {
                        if (tmpNum > 0) { 
                            await selectedOneMoreL(strList[i], actList);
                        } else {
                            await selectedOneLessL(aChoice, cMap.row);
                        }
                    }
                } else {
                    if (!aChoice.isActive) await selectObjectL(strList[i], actList);
                }
            } else {
                const variable = variableMap.get(baseId[0]);

                if (typeof variable !== 'undefined') {
                    variable.isTrue = true;
                    activatedMap.set(variable.id, {multiple: 0, isVariable: true});
                }
            }
        }
    }
    await activateTempChoices({linkedObjects: []});
    await deselectMissingReq('', {linkedObjects: []});
}
export async function loadActivated(str: string) {
    await cleanActivated(false);
    await activateProc(str);
}
