import { playSet } from './play-state';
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

// Page and point bar colours a choice can change: the choices that do so now (stack on app; the last one wins) and
// the project's own value, kept on app while the stack exists.
interface StyleEffect { field: string; stack: string; own: string; fallback: string }
const STYLE: Record<'bgImage' | 'bgColor' | 'barBg' | 'barIcon' | 'barText', StyleEffect> = {
    bgImage: { field: 'backgroundImage', stack: 'bgImageStack', own: 'defaultBgImage', fallback: '' },
    bgColor: { field: 'backgroundColor', stack: 'bgColorStack', own: 'defaultBgColor', fallback: '#FFFFFFFF' },
    barBg: { field: 'barBackgroundColor', stack: 'barBgColorStack', own: 'defaultBarBgColor', fallback: '#FFFFFFFF' },
    barIcon: { field: 'barIconColor', stack: 'barIconColorStack', own: 'defaultBarIconColor', fallback: '#0000008A' },
    barText: { field: 'barTextColor', stack: 'barTextColorStack', own: 'defaultBarTextColor', fallback: '#000000' }
};

function styleEffects(localChoice: Choice | SelectableAddon): [StyleEffect, string | undefined][] {
    const out: [StyleEffect, string | undefined][] = [];
    if (localChoice.changeBackground) {
        if (localChoice.changeBgImage) out.push([STYLE.bgImage, localChoice.bgImage]);
        else out.push([STYLE.bgColor, localChoice.changedBgColorCode]);
    }
    if (localChoice.changePointBar) {
        if (localChoice.changeBarBgColorIsOn) out.push([STYLE.barBg, localChoice.changedBarBgColor]);
        if (localChoice.changeBarIconColorIsOn) out.push([STYLE.barIcon, localChoice.changedBarIconColor]);
        if (localChoice.changeBarTextColorIsOn) out.push([STYLE.barText, localChoice.changedBarTextColor]);
    }
    return out;
}

function applyStyle({ field, stack, own, fallback }: StyleEffect, id: string, value: string | undefined) {
    if (typeof value === 'undefined') return;
    if (typeof app[stack] === 'undefined') {
        app[stack] = [];
        app[own] = app.styling[field] || fallback;
    }
    app[stack].push({ id, data: value });
    app.styling[field] = value;
}

function revertStyle({ field, stack, own, fallback }: StyleEffect, id: string) {
    const list: { id: string, data: string }[] | undefined = app[stack];
    if (typeof list === 'undefined') return;
    const idx = list.findIndex(item => item.id === id);
    if (idx !== -1) list.splice(idx, 1);

    if (list.length > 0) {
        app.styling[field] = list[list.length - 1].data;
    } else {
        app.styling[field] = app[own] || fallback;
        delete app[stack];
        // Else "clear selected" later undoes a colour the author has changed since.
        delete app[own];
    }
}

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
                playSet('rows', aRow, 'allowedChoices', aRow.allowedChoices + localChoice.numbAddToAllowChoice * direction);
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

    for (const [effect] of styleEffects(localChoice)) revertStyle(effect, localChoice.id);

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

    for (const [effect, value] of styleEffects(localChoice)) applyStyle(effect, localChoice.id, value);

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
// hiddenContentsType -> the row flag that hides it.
const HIDDEN_FLAG: Record<string, string> = {
    '1': 'objectTitleRemoved', '2': 'objectImageRemoved', '3': 'objectTextRemoved', '4': 'objectScoreRemoved',
    '5': 'objectRequirementRemoved', '6': 'addonTitleRemoved', '7': 'addonImageRemoved', '8': 'addonTextRemoved',
    '9': 'unselAddonRemoved', '10': 'unmetAddonRemoved'
};
function setHiddenContent(localChoice: Choice | SelectableAddon, hide: boolean) {
    if (!localChoice.isContentHidden || !localChoice.hiddenContentsRow || !localChoice.hiddenContentsType) return;
    for (const id of localChoice.hiddenContentsRow) {
        const hRow = rowMap.get(id);
        if (typeof hRow === 'undefined') continue;
        if (hide && !hRow.textIsRemoved) playSet('rows', hRow, 'textIsRemoved', true);
        for (const type of localChoice.hiddenContentsType) {
            const flag = HIDDEN_FLAG[type];
            if (flag) playSet('rows', hRow, flag, hide || undefined);
        }
    }
}
export const selectHideContent = (localChoice: Choice | SelectableAddon) => setHiddenContent(localChoice, true);
export const deselectHideContent = (localChoice: Choice | SelectableAddon) => setHiddenContent(localChoice, false);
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
