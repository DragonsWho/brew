import { get } from 'svelte/store';
import { type Choice, type SelectableAddon, type ChoiceOptions, type Row } from '../types';
import { DISABLED } from '../constants';
import { tick } from 'svelte';
import { choiceMap, groupMap, activatedMap, tmpActivatedMap, rowMap, app, currentComponent } from '../state/app.svelte';
import { musicPlayer, playBgm, waitingBgmList, bgmVariables, initYoutubePlayer } from '../media/bgm.svelte';
import { wordDialog, imgDialog } from '../state/ui.svelte';
import { rt } from '../state/runtime';
import { revertWidth, applyWidth } from '../layout/width';
import { revertTemplate, applyTemplate } from '../styling/styling';
import { checkRequirements } from './requirements';
import { deselectTempActivate, deselectForceActivate, selectForceActivate, selectForceRandomActivate } from './activation';
import { cancelPendingForcedSelection, registerPendingForcedDeselect, releasePendingForcedDeselect, runDetachedChoiceTask, registerPendingForcedSelection, releasePendingForcedSelection } from './selection-queue';
import { selectedOneLess, deselectObject } from './select';

function clearWordDialog() {
    wordDialog.currentDialog = 'none';
    wordDialog.context = '';
    wordDialog.cFunc = () => {};
    wordDialog.isDeselect = false;
    wordDialog.isForced = false;
    wordDialog.isWord = false;
    wordDialog.prevText = '';
    wordDialog.title = '';
}
function clearImgDialog() {
    imgDialog.currentDialog = 'none';
    delete imgDialog.data;
    imgDialog.imgProp = '';
    imgDialog.isDeselect = false;
    imgDialog.isForced = false;
}
export function openWordDialog(localChoice: Choice | SelectableAddon, options: {isWord?: boolean, isDeselect?: boolean, isForced?: boolean}): Promise<{ status: 'accept'; wordText: string } | { status: 'cancel' } | { status: 'deselect' }> {
    return new Promise((resolve) => {
        let done = false;
        wordDialog.context = localChoice.wordPromptText || '';
        wordDialog.prevText = localChoice.wordChangeSelect || '';
        wordDialog.isWord = options.isWord;
        wordDialog.isDeselect = options.isDeselect;
        wordDialog.isForced = options.isForced;
        wordDialog.currentDialog = 'dlgCommon';
        wordDialog.cFunc = (e, wordText) => {
            if (done) return;
            done = true;
            clearWordDialog();
            if (e.detail.action === 'accept') {
                resolve({ status: 'accept', wordText: wordText || '' });
            } else if (e.detail.action === 'deselect') {
                resolve({ status: 'deselect' });
            } else {
                resolve({ status: 'cancel' });
            }
        };
    });
}
export function openImgDialog(localChoice: Choice | SelectableAddon, options: {isDeselect?: boolean, isForced?: boolean}): Promise<{ status: 'accept'; wordText: string } | { status: 'cancel' } | { status: 'deselect' }> {
    return new Promise((resolve) => {
        let done = false;
        imgDialog.currentDialog = 'appImageUpload';
        imgDialog.data = localChoice;
        imgDialog.imgProp = 'image';
        imgDialog.isDeselect = options.isDeselect;
        imgDialog.isForced = options.isForced;
        imgDialog.cFunc = (e) => {
            if (done) return;
            done = true;
            clearImgDialog();
            if (e.detail.action === 'deselect') {
                resolve({ status: 'deselect' });
            } else {
                resolve({ status: 'cancel' });
            }
        }
    });
}
export async function deselectActivateOther(localChoice: Choice | SelectableAddon, options: ChoiceOptions) {
    if (!localChoice.activateOtherChoice || typeof localChoice.activateThisChoice === 'undefined') return;
    const isAct = rt.isActivating;
    if (!isAct) rt.isActivating = true;

    try {
        const selNum = Math.abs(localChoice.multipleUseVariable - 1);
        const forceAct = new Map<string, {choice: Choice | SelectableAddon, row: Row, num: number}>();
        if (localChoice.isActivateRandom) {
            if (typeof localChoice.activatedRandomMul !== 'undefined' && typeof localChoice.activatedRandomMul[selNum] !== 'undefined') {
                for (let i = 0; i < localChoice.activatedRandomMul[selNum].length; i++) {
                    const cID = localChoice.activatedRandomMul[selNum][i].split('/ON#');
                    const cMap = choiceMap.get(cID[0]);
                    if (typeof cMap !== 'undefined') {
                        const fRow = cMap.row;
                        const fChoice = cMap.choice;
                        const forceNum = cID.length > 1 ? Number(cID[1]) : 0;
                        if (fChoice.isActive) {
                            forceAct.set(fChoice.id, {choice: fChoice, row: fRow, num: forceNum});
                        } else {
                            await deselectTempActivate(localChoice, fChoice, forceNum);
                        }
                    }
                }
                localChoice.activatedRandomMul.splice(selNum, 1);
            } else if (typeof localChoice.activatedRandom !== 'undefined') {
                for (let i = 0; i < localChoice.activatedRandom.length; i++) {
                    const cMap = choiceMap.get(localChoice.activatedRandom[i]);
                    if (typeof cMap !== 'undefined') {
                        const fRow = cMap.row;
                        const fChoice = cMap.choice;
                        if (fChoice.isActive) {
                            forceAct.set(fChoice.id, {choice: fChoice, row: fRow, num: 0});
                        } else {
                            await deselectTempActivate(localChoice, fChoice, 0);
                        }
                    }
                }
                delete localChoice.activatedRandom;
            }
        } else {
            const list = localChoice.activateThisChoice.split(',');
            for (let i = 0; i < list.length; i++) {
                const item = list[i].split('/ON#');
                const forceNum = item.length > 1 ? parseInt(item[1]) : 0;
                const cMap = choiceMap.get(item[0]);
                if (typeof cMap !== 'undefined') {
                    const fRow = cMap.row;
                    const fChoice = cMap.choice;
                    const isPositiveMultiple = fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable && forceNum > 0 && !localChoice.isNotDeactivate;

                    if (isPositiveMultiple || fChoice.isActive) {
                        forceAct.set(fChoice.id, { choice: fChoice, row: fRow, num: forceNum });
                    } else {
                        await cancelPendingForcedSelection(localChoice.id, fChoice.id);
                        await deselectTempActivate(localChoice, fChoice, forceNum);
                    }
                } else {
                    const groupData = groupMap.get(item[0]);
                    if (typeof groupData !== 'undefined') {
                        const groupEle = groupData.elements;
                        for (let j = 0; j < groupEle.length; j++) {
                            const cMap = choiceMap.get(groupEle[j]);
                            if (typeof cMap !== 'undefined') {
                                const fRow = cMap.row;
                                const fChoice = cMap.choice;
                                const isPositiveMultiple = fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable && forceNum > 0 && !localChoice.isNotDeactivate;

                                if (isPositiveMultiple || fChoice.isActive) {
                                    forceAct.set(fChoice.id, { choice: fChoice, row: fRow, num: forceNum });
                                } else {
                                    await cancelPendingForcedSelection(localChoice.id, fChoice.id);
                                    await deselectTempActivate(localChoice, fChoice, forceNum);
                                }
                            }
                        }
                    }
                }
            }
        }

        for (const [_, val] of forceAct) {
            const newOptions = {...options, linkedObjects: [...options.linkedObjects]};
            const isPositiveMultiple = val.choice.isSelectableMultiple && val.choice.isMultipleUseVariable && val.num > 0 && !localChoice.isNotDeactivate;

            if (isPositiveMultiple) {
                const pending = registerPendingForcedDeselect(localChoice.id, val.choice.id, val.num);
                const task = (async () => {
                    const selectedSteps = await cancelPendingForcedSelection(localChoice.id, val.choice.id);

                    pending.selectionCompleted = selectedSteps ?? (val.choice.isActive ? val.num : 0);

                    if (pending.controller.signal.aborted) return;
                    if (!val.choice.isActive) {
                        await deselectTempActivate(localChoice, val.choice, val.num);
                        return;
                    }
                    if (pending.selectionCompleted <= 0) return;
                    await deselectForceActivate(localChoice, val.choice, val.row, pending.selectionCompleted, newOptions, pending.controller.signal, () => {
                        pending.completed += 1;
                    });
                })().finally(() => {
                    releasePendingForcedDeselect(localChoice.id, val.choice.id, pending);
                });

                pending.task = task;

                if (val.choice.isDeselectDelayed || val.choice.isFadeTransition) {
                    runDetachedChoiceTask(task, 'deselect', val.choice.id);
                } else {
                    await task;
                }

                continue;
            }

            if (val.choice.isDeselectDelayed || val.choice.isFadeTransition) {
                const pending = registerPendingForcedDeselect(localChoice.id, val.choice.id);

                const task = deselectForceActivate(localChoice, val.choice, val.row, val.num, newOptions, pending.controller.signal, () => {
                    pending.completed += 1;
                }).finally(() => {
                    releasePendingForcedDeselect(localChoice.id, val.choice.id, pending);
                });

                pending.task = task;
                runDetachedChoiceTask(task, 'deselect', val.choice.id);
            } else {
                await deselectForceActivate(localChoice, val.choice, val.row, val.num, newOptions);
            }
        }
    } finally {
        if (!isAct) rt.isActivating = false;
    }
}
export async function selectActivateOther(localChoice: Choice | SelectableAddon, options: ChoiceOptions) {
    if (!localChoice.activateOtherChoice || typeof localChoice.activateThisChoice === 'undefined') return;
    const isAct = rt.isActivating;
    if (!isAct) rt.isActivating = true;

    try {
        const newOptions = {...options};
        newOptions.isOverDlg = false;
        newOptions.isOverImg = false;
        newOptions.isForced = true;

        const activateTarget = async (fChoice: Choice | SelectableAddon, fRow: Row, forceNum: number) => {
            const forceOptions = {...newOptions, linkedObjects: [...newOptions.linkedObjects]};
            const isPositiveMultiple = fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable && forceNum > 0;

            if (isPositiveMultiple || fChoice.isSelectDelayed || fChoice.isFadeTransition) {
                const pending = registerPendingForcedSelection(localChoice.id, fChoice.id);

                const task = selectForceActivate(localChoice, fChoice, fRow, forceNum, forceOptions, pending.controller.signal, () => {
                    pending.completed += 1;
                }).finally(() => {
                    releasePendingForcedSelection(localChoice.id, fChoice.id, pending);
                });

                pending.task = task;

                if (fChoice.isSelectDelayed || fChoice.isFadeTransition ) {
                    runDetachedChoiceTask(task, 'select', fChoice.id);
                } else {
                    await task;
                }
            } else {
                await selectForceActivate(localChoice, fChoice, fRow, forceNum, forceOptions);
            }
        };

        if (localChoice.isActivateRandom) {
            await selectForceRandomActivate(localChoice, newOptions);
        } else {
            const list = localChoice.activateThisChoice.split(',');
            for (let i = 0; i < list.length; i++) {
                const item = list[i].split('/ON#');
                const isMul = item.length > 1;
                const forceNum = isMul ? parseInt(item[1]) : 0;
                const cMap = choiceMap.get(item[0]);
                if (typeof cMap !== 'undefined') {
                    await activateTarget(cMap.choice, cMap.row, forceNum);

                    continue;
                }

                const groupData = groupMap.get(item[0]);
                if (typeof groupData === 'undefined') continue;

                for (let j = 0; j < groupData.elements.length; j++) {
                    const cMap = choiceMap.get(groupData.elements[j]);
                    if (typeof cMap === 'undefined') continue;

                    await activateTarget(cMap.choice, cMap.row, forceNum);
                }
            }
        }
    } finally {
        if (!isAct) rt.isActivating = false;
    }
}
export const deactivateSelf = new Map<string, number>();
export async function selectDeactivateOther(localChoice : Choice | SelectableAddon, options: ChoiceOptions) {
    if (!localChoice.deactivateOtherChoice || typeof localChoice.deactivateThisChoice === 'undefined') return;

    const list = localChoice.deactivateThisChoice.split(',');
    const newOptions = {...options};
    newOptions.isOverDlg = true;
    newOptions.isOverImg = true;

    for (let i = 0; i < list.length; i++) {
        const item = list[i].split('/ON#');
        const deactiveNum = item.length > 1 ? parseInt(item[1]) : -1;
        const cMap = choiceMap.get(item[0]);
        if (typeof cMap !== 'undefined') {
            const dRow = cMap.row;
            const dChoice = cMap.choice;
            if (dChoice.isActive && !dChoice.forcedActivated) {
                if (localChoice.id === dChoice.id) {
                    deactivateSelf.set(localChoice.id, deactiveNum);
                    continue;
                }
                if (dChoice.isSelectableMultiple && dChoice.isMultipleUseVariable) {
                    const num = deactiveNum === -1 ? dChoice.multipleUseVariable : deactiveNum;
                    for (let j = 0; j < num; j++) {
                        await selectedOneLess(dChoice, dRow, newOptions);
                    }
                } else {
                    await deselectObject(dChoice, dRow, newOptions);
                }
            }
        } else {
            const groupData = groupMap.get(item[0]);
            if (typeof groupData !== 'undefined') {
                const groupEle = groupData.elements;
                for (let j = 0; j < groupEle.length; j++) {
                    const cMap = choiceMap.get(groupEle[j]);
                    if (typeof cMap !== 'undefined') {
                        const dRow = cMap.row;
                        const dChoice = cMap.choice;
                        if (dChoice.isActive && !dChoice.forcedActivated) {
                            if (localChoice.id === dChoice.id) {
                                deactivateSelf.set(localChoice.id, deactiveNum);
                                continue;
                            }
                            if (dChoice.isSelectableMultiple && dChoice.isMultipleUseVariable) {
                                const num = deactiveNum === -1 ? dChoice.multipleUseVariable : deactiveNum;
                                for (let k = 0; k < num; k++) {
                                    await selectedOneLess(dChoice, dRow, newOptions);
                                }
                            } else {
                                await deselectObject(dChoice, dRow, newOptions);
                            }
                        }
                    }
                }
            }
        }
    }
}
export async function deselectMissingReq(localID: string, options: ChoiceOptions) {
    const newOptions = {...options};
    newOptions.linkedObjects = [];
    newOptions.isOverDlg = true;
    newOptions.isOverImg = true;
    for (const [id, val] of activatedMap) {
        const cMap = choiceMap.get(id);
        if (typeof cMap === 'undefined') continue;

        const aRow = cMap.row;
        const aChoice = cMap.choice;
        if (aChoice.id === localID) continue;
        if (aChoice.notDeselectedByReq) continue;

        if (!checkRequirements(aChoice.requireds)) {
            if (aChoice.forcedActivated) {
                delete aChoice.forcedActivated;
                tmpActivatedMap.set(aChoice.id, {multiple: val.multiple, activatedFrom: aChoice.activatedFrom});
            }
            if (val.multiple === 0) {
                if (aChoice.isActive) {
                    await deselectObject(aChoice, aRow, newOptions);
                }
            } else if (val.multiple > 0) {
                let num = 0;
                for (let i = 0; i < val.multiple; i++) {
                    if (aChoice.isActive) {
                        if (typeof aChoice.numMultipleTimesMinus !== 'undefined' && typeof aChoice.initMultipleTimesMinus !== 'undefined' && aChoice.numMultipleTimesMinus > aChoice.initMultipleTimesMinus) {
                            aChoice.numMultipleTimesMinus -= 1;
                            num += 1;
                        }
                        await selectedOneLess(aChoice, aRow, newOptions);
                    }
                }
                if (num > 0) {
                    const tChoice = tmpActivatedMap.get(aChoice.id);
                    if (typeof tChoice !== 'undefined') {
                        tChoice.multiple += num;
                    } else {
                        tmpActivatedMap.set(aChoice.id, {multiple: num, activatedFrom: aChoice.activatedFrom});
                    }
                }
            }
        }
    }
}
export function addAllowedChoice(localChoice: Choice | SelectableAddon, options: ChoiceOptions, direction: number) {
    const newOptions = {...options};
    newOptions.linkedObjects = [];
    newOptions.isOverDlg = false;
    newOptions.isOverImg = false;
    if (localChoice.addToAllowChoice && typeof localChoice.idOfAllowChoice !== 'undefined' && typeof localChoice.numbAddToAllowChoice !== 'undefined') {
        for (let i = 0; i < localChoice.idOfAllowChoice.length; i++) {
            const aRow = rowMap.get(localChoice.idOfAllowChoice[i]);
            if (typeof aRow !== 'undefined') {
                aRow.allowedChoices += localChoice.numbAddToAllowChoice * direction;
                if (aRow.allowedChoices > 0 && aRow.currentChoices > aRow.allowedChoices) {
                    for (let j = 0; j < aRow.objects.length; j++) {
                        const thisChoice = aRow.objects[j];
                        if (thisChoice.isActive && !thisChoice.isCountDisabled) {
                            if (!thisChoice.forcedActivated) {
                                if (thisChoice.isSelectableMultiple) {
                                    let counter = thisChoice.multipleUseVariable;
                                    for (let k = 0; k < counter; k++) {
                                        selectedOneLess(thisChoice, aRow, newOptions);
                                    }
                                } else {
                                    deselectObject(thisChoice, aRow, newOptions);
                                }
                            }
                        }
                        if (aRow.allowedChoices >= aRow.currentChoices) {
                            break;
                        }
                    }
                }
            }
        }
    }
}
export function deselectEffectProc(localChoice: Choice | SelectableAddon) {
    if (localChoice.setBgmIsOn && musicPlayer) {
        if (localChoice.bgmId) {
            playBgm(localChoice, localChoice.bgmId, 0, false, ++rt.requestId);
            let idx = waitingBgmList.indexOf(localChoice.id);
            if (idx !== DISABLED) {
                waitingBgmList.splice(idx, 1);
            }
            idx = waitingBgmList.length - 1;
            if (idx > DISABLED) {
                const cMap = choiceMap.get(waitingBgmList[idx]);

                if (typeof cMap !== 'undefined') {
                    const wChoice = cMap.choice;
                    const wId = wChoice.bgmId;

                    if (!bgmVariables.bgmIsPlaying && wId) {
                        if (bgmVariables.bgmWaitTimer !== 0) {
                            window.clearTimeout(bgmVariables.bgmWaitTimer);
                            bgmVariables.bgmWaitTimer = 0;
                        }

                        bgmVariables.bgmWaitTimer = window.setTimeout(() => {
                            if (!bgmVariables.bgmIsPlaying && wChoice.isActive) {
                                waitingBgmList.splice(idx, 1);
                                playBgm(wChoice, wId, 0, true, ++rt.requestId);
                            }
                            window.clearTimeout(bgmVariables.bgmWaitTimer);
                            bgmVariables.bgmWaitTimer = 0;
                        }, 1000);
                    }
                }
            }
        }
    }

    if (localChoice.muteBgm && musicPlayer) {
        const player = get(musicPlayer);

        app.isMute = false;
        if (player && typeof player.unMute === 'function') {
            try {
                player.unMute();
            } catch (err) {
                console.error(err);
            }
        }
    }

    if (localChoice.changeBackground) {
        if (localChoice.changeBgImage) {
            if (typeof app.bgImageStack !== 'undefined') {
                const idx = app.bgImageStack.findIndex(item => item.id === localChoice.id);
                if (idx !== -1) app.bgImageStack.splice(idx, 1);

                const leng = app.bgImageStack.length;
                if (leng > 0) {
                    app.styling.backgroundImage = app.bgImageStack[leng - 1].data;
                } else {
                    app.styling.backgroundImage = app.defaultBgImage || '';
                    delete app.bgImageStack;
                }
            }
        } else {
            if (typeof localChoice.changedBgColorCode !== 'undefined') {
                if (typeof app.bgColorStack !== 'undefined') {
                    const idx = app.bgColorStack.findIndex(item => item.id === localChoice.id);
                    if (idx !== -1) app.bgColorStack.splice(idx, 1);

                    const leng = app.bgColorStack.length;
                    if (leng > 0) {
                        app.styling.backgroundColor = app.bgColorStack[leng - 1].data;
                    } else {
                        app.styling.backgroundColor = app.defaultBgColor || '#FFFFFFFF';
                        delete app.bgColorStack;
                    }
                }
            }
        }
    }
    
    if (localChoice.changePointBar) {
        if (localChoice.changeBarBgColorIsOn && typeof localChoice.changedBarBgColor !== 'undefined') {
            if (typeof app.barBgColorStack !== 'undefined') {
                const idx = app.barBgColorStack.findIndex(item => item.id === localChoice.id);
                if (idx !== -1) app.barBgColorStack.splice(idx, 1);

                const leng = app.barBgColorStack.length;
                if (leng > 0) {
                    app.styling.barBackgroundColor = app.barBgColorStack[leng - 1].data;
                } else {
                    app.styling.barBackgroundColor = app.defaultBarBgColor || '#FFFFFFFF';
                    delete app.barBgColorStack;
                }
            }
        }
        if (localChoice.changeBarIconColorIsOn && typeof localChoice.changedBarIconColor !== 'undefined') {
            if (typeof app.barIconColorStack !== 'undefined') {
                const idx = app.barIconColorStack.findIndex(item => item.id === localChoice.id);
                if (idx !== -1) app.barIconColorStack.splice(idx, 1);

                const leng = app.barIconColorStack.length;
                if (leng > 0) {
                    app.styling.barIconColor = app.barIconColorStack[leng - 1].data;
                } else {
                    app.styling.barIconColor = app.defaultBarIconColor || '#0000008A';
                    delete app.barIconColorStack;
                }
            }
        }
        if (localChoice.changeBarTextColorIsOn && typeof localChoice.changedBarTextColor !== 'undefined') {
            if (typeof app.barTextColorStack !== 'undefined') {
                const idx = app.barTextColorStack.findIndex(item => item.id === localChoice.id);
                if (idx !== -1) app.barTextColorStack.splice(idx, 1);

                const leng = app.barTextColorStack.length;
                if (leng > 0) {
                    app.styling.barTextColor = app.barTextColorStack[leng - 1].data;
                } else {
                    app.styling.barTextColor = app.defaultBarIconColor || '#000000';
                    delete app.barTextColorStack;
                }
            }
        }
    }

    if (localChoice.changeTemplates) {
        if (localChoice.changeTemplatesList && localChoice.changeToThisTemplate) {
            const list = localChoice.changeTemplatesList.split(',');
            
            for (let i = 0; i < list.length; i++) {
                const item = list[i];
                const cMap = choiceMap.get(item);
                if (typeof cMap !== 'undefined') {
                    const tChoice = cMap.choice;
                    revertTemplate(tChoice, localChoice.id);

                    if (localChoice.changeAddonTemplate) {
                        for (let j = 0; j < tChoice.addons.length; j++) {
                            const tAddon = tChoice.addons[j];
                            revertTemplate(tAddon, localChoice.id);
                        }
                    }
                    continue;
                }

                const tRow = rowMap.get(item);
                if (typeof tRow !== 'undefined') {
                    revertTemplate(tRow, localChoice.id);
                    continue;
                }

                const groupData = groupMap.get(item);
                if (typeof groupData !== 'undefined') {
                    const groupRowEle = groupData.rowElements;

                    for (let j = 0; j < groupRowEle.length; j++) {
                        const gtRow = rowMap.get(groupRowEle[j]);
                        if (typeof gtRow !== 'undefined') {
                            revertTemplate(gtRow, localChoice.id);
                        }
                    }
                    const groupEle = groupData.elements;                                    
                    for (let j = 0; j < groupEle.length; j++) {
                        const gcMap = choiceMap.get(groupEle[j]);
                        if (typeof gcMap !== 'undefined') {
                            const gtChoice = gcMap.choice;
                            revertTemplate(gtChoice, localChoice.id);

                            if (localChoice.changeAddonTemplate) {
                                for (let k = 0; k < gtChoice.addons.length; k++) {
                                    const gtAddon = gtChoice.addons[k];
                                    revertTemplate(gtAddon, localChoice.id);
                                }
                            }
                        }
                    }
                    continue;
                }
            }
        }
    }

    if (localChoice.changeWidth) {
        if (localChoice.changeWidthList && localChoice.changeToThisWidth) {
            const list = localChoice.changeWidthList.split(',');
            
            for (let i = 0; i < list.length; i++) {
                const item = list[i];
                const cMap = choiceMap.get(item);
                if (typeof cMap !== 'undefined') {
                    const tChoice = cMap.choice;
                    revertWidth(tChoice, localChoice.id);
                    continue;
                }

                const tRow = rowMap.get(item);
                if (typeof tRow !== 'undefined') {
                    revertWidth(tRow, localChoice.id);
                    continue;
                }

                const groupData = groupMap.get(item);
                if (typeof groupData !== 'undefined') {
                    const groupRowEle = groupData.rowElements;

                    for (let j = 0; j < groupRowEle.length; j++) {
                        const gtRow = rowMap.get(groupRowEle[j]);
                        if (typeof gtRow !== 'undefined') {
                            revertWidth(gtRow, localChoice.id);
                        }
                    }
                    const groupEle = groupData.elements;                                    
                    for (let j = 0; j < groupEle.length; j++) {
                        const gcMap = choiceMap.get(groupEle[j]);
                        if (typeof gcMap !== 'undefined') {
                            const gtChoice = gcMap.choice;
                            revertWidth(gtChoice, localChoice.id);
                        }
                    }
                    continue;
                }
            }
        }
    }
}
export function selectEffectProc(localChoice: Choice | SelectableAddon, isLoad: boolean = false) {
    if (localChoice.setBgmIsOn && localChoice.bgmId) {
        const play = () => {
            if (!localChoice.bgmId) return;

            if (bgmVariables.bgmWaitTimer !== 0) {
                window.clearTimeout(bgmVariables.bgmWaitTimer);
                bgmVariables.bgmWaitTimer = 0;
            }
            if (bgmVariables.isBgmInit || localChoice.useAudioURL) {
                playBgm(localChoice, localChoice.bgmId, 0, true, ++rt.requestId);
            } else {
                initYoutubePlayer(localChoice);
            }
        }

        if (isLoad) {
            if (rt.tempEffectTimer !== 0) {
                window.clearTimeout(rt.tempEffectTimer);
                rt.tempEffectTimer = 0;
            }
            rt.tempEffectTimer = window.setTimeout(play, 100);
        } else {
            play();
        }
    }

    if (localChoice.muteBgm && musicPlayer) {
        const player = get(musicPlayer);

        app.isMute = true;
        if (player && typeof player.mute === 'function') {
            player.mute();
        }
    }

    if (localChoice.changeBackground) {
        if (localChoice.changeBgImage) {
            if (typeof localChoice.bgImage !== 'undefined') {
                if (typeof app.bgImageStack === 'undefined') {
                    app.bgImageStack = [];
                    app.defaultBgImage = app.styling.backgroundImage || '';
                }
                app.bgImageStack.push({id: localChoice.id, data: localChoice.bgImage});
                app.styling.backgroundImage = localChoice.bgImage;
            }
        } else {
            if (typeof localChoice.changedBgColorCode !== 'undefined') {
                if (typeof app.bgColorStack === 'undefined') {
                    app.bgColorStack = [];
                    app.defaultBgColor = app.styling.backgroundColor || '';
                }
                app.bgColorStack.push({id: localChoice.id, data: localChoice.changedBgColorCode});
                app.styling.backgroundColor = localChoice.changedBgColorCode;
            }
        }
    }

    if (localChoice.changePointBar) {
        if (localChoice.changeBarBgColorIsOn && typeof localChoice.changedBarBgColor !== 'undefined') {
            if (typeof app.barBgColorStack === 'undefined') {
                app.barBgColorStack = [];
                app.defaultBarBgColor = app.styling.barBackgroundColor || '#FFFFFFFF';
            }
            app.barBgColorStack.push({id: localChoice.id, data: localChoice.changedBarBgColor});
            app.styling.barBackgroundColor = localChoice.changedBarBgColor;
        }
        if (localChoice.changeBarIconColorIsOn && typeof localChoice.changedBarIconColor !== 'undefined') {
            if (typeof app.barIconColorStack === 'undefined') {
                app.barIconColorStack = [];
                app.defaultBarIconColor = app.styling.barIconColor || '#0000008A';
            }
            app.barIconColorStack.push({id: localChoice.id, data: localChoice.changedBarIconColor});
            app.styling.barIconColor = localChoice.changedBarIconColor;
        }
        if (localChoice.changeBarTextColorIsOn && typeof localChoice.changedBarTextColor !== 'undefined') {
            if (typeof app.barTextColorStack === 'undefined') {
                app.barTextColorStack = [];
                app.defaultBarTextColor = app.styling.barTextColor || '#000000';
            }
            app.barTextColorStack.push({id: localChoice.id, data: localChoice.changedBarTextColor});
            app.styling.barTextColor = localChoice.changedBarTextColor;
        }
    }

    if (localChoice.changeTemplates) {
        if (localChoice.changeTemplatesList && localChoice.changeToThisTemplate) {
            const list = localChoice.changeTemplatesList.split(',');
            
            for (let i = 0; i < list.length; i++) {
                const item = list[i];
                const cMap = choiceMap.get(item);
                if (typeof cMap !== 'undefined') {
                    const tChoice = cMap.choice;
                    applyTemplate(tChoice, localChoice.id, localChoice.changeToThisTemplate);

                    if (localChoice.changeAddonTemplate) {
                        for (let j = 0; j < tChoice.addons.length; j++) {
                            const tAddon = tChoice.addons[j];
                            applyTemplate(tAddon, localChoice.id, localChoice.changeToThisTemplate);
                        }
                    }
                    continue;
                }

                const tRow = rowMap.get(item);
                if (typeof tRow !== 'undefined') {
                    applyTemplate(tRow, localChoice.id, localChoice.changeToThisTemplate);
                    continue;
                }

                const groupData = groupMap.get(item);
                if (typeof groupData !== 'undefined') {
                    const groupRowEle = groupData.rowElements;

                    for (let j = 0; j < groupRowEle.length; j++) {
                        const gtRow = rowMap.get(groupRowEle[j]);
                        if (typeof gtRow !== 'undefined') {
                            applyTemplate(gtRow, localChoice.id, localChoice.changeToThisTemplate);
                        }
                    }
                    const groupEle = groupData.elements;                                    
                    for (let j = 0; j < groupEle.length; j++) {
                        const gcMap = choiceMap.get(groupEle[j]);
                        if (typeof gcMap !== 'undefined') {
                            const gtChoice = gcMap.choice;
                            applyTemplate(gtChoice, localChoice.id, localChoice.changeToThisTemplate);

                            if (localChoice.changeAddonTemplate) {
                                for (let k = 0; k < gtChoice.addons.length; k++) {
                                    const gtAddon = gtChoice.addons[k];
                                    applyTemplate(gtAddon, localChoice.id, localChoice.changeToThisTemplate);
                                }
                            }
                        }
                    }
                    continue;
                }
            }
        }
    }

    if (localChoice.changeWidth) {
        if (localChoice.changeWidthList && localChoice.changeToThisWidth) {
            const list = localChoice.changeWidthList.split(',');
            
            for (let i = 0; i < list.length; i++) {
                const item = list[i];
                const cMap = choiceMap.get(item);
                if (typeof cMap !== 'undefined') {
                    const tChoice = cMap.choice;
                    applyWidth(tChoice, localChoice.id, localChoice.changeToThisWidth);
                    continue;
                }

                const tRow = rowMap.get(item);
                if (typeof tRow !== 'undefined') {
                    applyWidth(tRow, localChoice.id, localChoice.changeToThisWidth);
                    continue;
                }

                const groupData = groupMap.get(item);
                if (typeof groupData !== 'undefined') {
                    const groupRowEle = groupData.rowElements;

                    for (let j = 0; j < groupRowEle.length; j++) {
                        const gtRow = rowMap.get(groupRowEle[j]);
                        if (typeof gtRow !== 'undefined') {
                            applyWidth(gtRow, localChoice.id, localChoice.changeToThisWidth);
                        }
                    }
                    const groupEle = groupData.elements;                                    
                    for (let j = 0; j < groupEle.length; j++) {
                        const gcMap = choiceMap.get(groupEle[j]);
                        if (typeof gcMap !== 'undefined') {
                            const gtChoice = gcMap.choice;
                            applyWidth(gtChoice, localChoice.id, localChoice.changeToThisWidth);
                        }
                    }
                    continue;
                }
            }
        }
    }
}
export function deselectHideContent(localChoice: Choice | SelectableAddon) {
    if (localChoice.isContentHidden && typeof localChoice.hiddenContentsRow !== 'undefined' && typeof localChoice.hiddenContentsType !== 'undefined') {
        for (let i = 0; i < localChoice.hiddenContentsRow.length; i++) {
            const hRow = rowMap.get(localChoice.hiddenContentsRow[i]);
            if (typeof hRow !== 'undefined') {
                for (let j = 0; j < localChoice.hiddenContentsType.length; j++) {
                    switch (localChoice.hiddenContentsType[j]) {
                        case '1':
                            delete hRow.objectTitleRemoved;
                            break;
                        case '2':
                            delete hRow.objectImageRemoved;
                            break;
                        case '3':
                            delete hRow.objectTextRemoved;
                            break;
                        case '4':
                            delete hRow.objectScoreRemoved;
                            break;
                        case '5':
                            delete hRow.objectRequirementRemoved;
                            break;
                        case '6':
                            delete hRow.addonTitleRemoved;
                            break;
                        case '7':
                            delete hRow.addonImageRemoved;
                            break;
                        case '8':
                            delete hRow.addonTextRemoved;
                            break;
                        case '9':
                            delete hRow.unselAddonRemoved;
                            break;
                        case '10':
                            delete hRow.unmetAddonRemoved;
                            break;
                        default:
                            break;
                    }
                }
            }
        }
    }
}
export function selectHideContent(localChoice: Choice | SelectableAddon) {
    if (localChoice.isContentHidden && typeof localChoice.hiddenContentsRow !== 'undefined' && typeof localChoice.hiddenContentsType !== 'undefined') {
        for (let i = 0; i < localChoice.hiddenContentsRow.length; i++) {
            const hRow = rowMap.get(localChoice.hiddenContentsRow[i]);
            if (typeof hRow !== 'undefined') {
                if (!hRow.textIsRemoved) hRow.textIsRemoved = true;
                for (let j = 0; j < localChoice.hiddenContentsType.length; j++) {
                    switch (localChoice.hiddenContentsType[j]) {
                        case '1':
                            hRow.objectTitleRemoved = true;
                            break;
                        case '2':
                            hRow.objectImageRemoved = true;
                            break;
                        case '3':
                            hRow.objectTextRemoved = true;
                            break;
                        case '4':
                            hRow.objectScoreRemoved = true;
                            break;
                        case '5':
                            hRow.objectRequirementRemoved = true;
                            break;
                        case '6':
                            hRow.addonTitleRemoved = true;
                            break;
                        case '7':
                            hRow.addonImageRemoved = true;
                            break;
                        case '8':
                            hRow.addonTextRemoved = true;
                            break;
                        case '9':
                            hRow.unselAddonRemoved = true;
                            break;
                        case '10':
                            hRow.unmetAddonRemoved = true;
                            break;
                        default:
                            break;
                    }
                }
            }
        }
    }
}
export function selectScroll(localChoice: Choice | SelectableAddon, options: ChoiceOptions) {
    if (localChoice.scrollToRow) {
        tick().then(() => {
            setTimeout(() => {
                if (localChoice.scrollToObject) {
                    if (localChoice.scrollObjectId) {
                        const cMap = choiceMap.get(localChoice.scrollObjectId);
                        if (typeof cMap !== 'undefined') {
                            const sChoice = cMap.choice;
                            const sRow = cMap.row;
                            const idx = app.useToolbarBtn || !options.bCreatorMode || currentComponent.value === 'appCyoaViewer' ? sRow.index : sRow.index + 1;
                            const sIdx = currentComponent.value === 'appCyoaViewer' ? 0 : 1;
                            const tIdx = currentComponent.value === 'appCyoaViewer' || !app.useChoiceEditBtn ? 1 : 2;
                            const divs = options.mainDiv?.children[idx]?.children[sIdx].children[tIdx].children;
                            if (typeof divs !== 'undefined') {
                                if (options.isBackpack) {
                                    const thisWindow = document.getElementById('backpackDialog');
                                    thisWindow?.scrollTo({top: divs[sChoice.index].getBoundingClientRect().top + window.scrollY, behavior: 'smooth'});
                                }
                                window.scrollTo({top: divs[sChoice.index].getBoundingClientRect().top + window.scrollY, behavior: 'smooth'});
                            }
                        }
                    }
                } else {
                    if (localChoice.scrollRowId) {
                        const sRow = rowMap.get(localChoice.scrollRowId);
                        if (typeof sRow !== 'undefined') {
                            const divs = options.mainDiv?.children;
                            if (typeof divs !== 'undefined') {
                                const idx = app.useToolbarBtn || !options.bCreatorMode ? sRow.index : sRow.index + 1;
                                if (options.isBackpack) {
                                    const thisWindow = document.getElementById('backpackDialog');
                                    thisWindow?.scrollTo({top: divs[idx].getBoundingClientRect().top + window.scrollY, behavior: 'smooth'});
                                } else {
                                    window.scrollTo({top: divs[idx].getBoundingClientRect().top + window.scrollY, behavior: 'smooth'});
                                }
                            }
                        }
                    }
                }
            }, 10);
        });
    }
}
