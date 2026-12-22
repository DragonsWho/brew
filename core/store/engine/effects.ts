import { playSet } from './play-state';
import { type ChoiceOptions } from '../types';
import { DISABLED } from '../constants';
import { tick } from 'svelte';
import { choiceMap, activatedMap, tmpActivatedMap, rowMap, app, currentComponent } from '../state/app.svelte';
import { musicPlayer, playBgm, waitingBgmList, bgmVariables, initYoutubePlayer, muteBgm, stopTimer } from '../media/bgm.svelte';
import { wordDialog, imgDialog } from '../state/ui.svelte';
import { rt } from '../state/runtime';
import { revertWidth, applyWidth } from '../layout/width';
import { revertTemplate, applyTemplate } from '../styling/styling';
import { checkRequirements } from './requirements';
import { type AnyChoice, type Place, isCounted, listed, styledBy } from './targets';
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

function styleEffects(localChoice: AnyChoice): [StyleEffect, string | undefined][] {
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

export function clearStyles() {
    for (const { field, stack, own } of Object.values(STYLE)) {
        if (typeof app[own] !== 'undefined') app.styling[field] = app[own];
        delete app[own];
        delete app[stack];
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
export function openWordDialog(localChoice: AnyChoice, options: {isWord?: boolean, isDeselect?: boolean, isForced?: boolean}): Promise<{ status: 'accept'; wordText: string } | { status: 'cancel' } | { status: 'deselect' }> {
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
export function openImgDialog(localChoice: AnyChoice, options: {isDeselect?: boolean, isForced?: boolean}): Promise<{ status: 'accept'; wordText: string } | { status: 'cancel' } | { status: 'deselect' }> {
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
export async function deselectActivateOther(localChoice: AnyChoice, options: ChoiceOptions) {
    if (!localChoice.activateOtherChoice || typeof localChoice.activateThisChoice === 'undefined') return;
    const isAct = rt.isActivating;
    if (!isAct) rt.isActivating = true;

    try {
        const use = Math.abs(localChoice.multipleUseVariable - 1);
        const takesUses = (choice: AnyChoice, uses: number) => isCounted(choice) && uses > 0 && !localChoice.isNotDeactivate;
        const active = new Map<string, Place & { uses: number }>();

        if (!localChoice.isActivateRandom) {
            for (const { choice, row, uses = 0 } of listed(localChoice.activateThisChoice)) {
                if (takesUses(choice, uses) || choice.isActive) {
                    active.set(choice.id, { choice, row, uses });
                } else {
                    await cancelPendingForcedSelection(localChoice.id, choice.id);
                    await deselectTempActivate(localChoice, choice, uses);
                }
            }
        } else {
            const drawn = localChoice.activatedRandomMul?.[use];
            for (const item of drawn ?? localChoice.activatedRandom ?? []) {
                const [id, n] = item.split(/\/R?ON#/); // RON: from a loaded build
                const place = choiceMap.get(id);
                if (!place) continue;
                const uses = n === undefined ? 0 : Number(n);
                if (place.choice.isActive) active.set(id, { choice: place.choice, row: place.row, uses });
                else await deselectTempActivate(localChoice, place.choice, uses);
            }
            if (drawn) localChoice.activatedRandomMul!.splice(use, 1);
            else delete localChoice.activatedRandom;
        }

        for (const { choice, row, uses } of active.values()) {
            const newOptions = {...options, linkedObjects: [...options.linkedObjects]};
            const waits = choice.isDeselectDelayed || choice.isFadeTransition;
            const counted = takesUses(choice, uses);
            if (!counted && !waits) {
                await deselectForceActivate(localChoice, choice, row, uses, newOptions);
                continue;
            }

            const pending = registerPendingForcedDeselect(localChoice.id, choice.id, counted ? uses : undefined);
            const { signal } = pending.controller;
            const onStep = () => { pending.completed += 1; };
            const takeBack = async () => {
                const selectedSteps = await cancelPendingForcedSelection(localChoice.id, choice.id);
                pending.selectionCompleted = selectedSteps ?? (choice.isActive ? uses : 0);
                if (signal.aborted) return;
                if (!choice.isActive) await deselectTempActivate(localChoice, choice, uses);
                else if (pending.selectionCompleted > 0) await deselectForceActivate(localChoice, choice, row, pending.selectionCompleted, newOptions, signal, onStep);
            };
            const task = (counted ? takeBack() : deselectForceActivate(localChoice, choice, row, uses, newOptions, signal, onStep))
                .finally(() => releasePendingForcedDeselect(localChoice.id, choice.id, pending));
            pending.task = task;

            if (waits) runDetachedChoiceTask(task, 'deselect', choice.id);
            else await task;
        }
    } finally {
        if (!isAct) rt.isActivating = false;
    }
}

export async function selectActivateOther(localChoice: AnyChoice, options: ChoiceOptions) {
    if (!localChoice.activateOtherChoice || typeof localChoice.activateThisChoice === 'undefined') return;
    const isAct = rt.isActivating;
    if (!isAct) rt.isActivating = true;

    try {
        const newOptions = {...options, isOverDlg: false, isOverImg: false, isForced: true};
        if (localChoice.isActivateRandom) {
            await selectForceRandomActivate(localChoice, newOptions);
            return;
        }

        const activate = async ({ choice, row, uses = 0 }: Place & { uses?: number }) => {
            const forceOptions = {...newOptions, linkedObjects: [...newOptions.linkedObjects]};
            const waits = choice.isSelectDelayed || choice.isFadeTransition;
            if (!waits && !(isCounted(choice) && uses > 0)) {
                await selectForceActivate(localChoice, choice, row, uses, forceOptions);
                return;
            }

            const pending = registerPendingForcedSelection(localChoice.id, choice.id);
            const task = selectForceActivate(localChoice, choice, row, uses, forceOptions, pending.controller.signal, () => { pending.completed += 1; })
                .finally(() => releasePendingForcedSelection(localChoice.id, choice.id, pending));
            pending.task = task;

            if (waits) runDetachedChoiceTask(task, 'select', choice.id);
            else await task;
        };
        for (const target of listed(localChoice.activateThisChoice)) await activate(target);
    } finally {
        if (!isAct) rt.isActivating = false;
    }
}

export const deactivateSelf = new Map<string, number>();
export async function selectDeactivateOther(localChoice : AnyChoice, options: ChoiceOptions) {
    if (!localChoice.deactivateOtherChoice || typeof localChoice.deactivateThisChoice === 'undefined') return;

    const newOptions = {...options, isOverDlg: true, isOverImg: true};
    for (const { choice, row, uses = -1 } of listed(localChoice.deactivateThisChoice)) {
        if (!choice.isActive || choice.forcedActivated) continue;

        if (localChoice.id === choice.id) {
            deactivateSelf.set(localChoice.id, uses);
        } else if (isCounted(choice)) {
            const num = uses === -1 ? choice.multipleUseVariable : uses;
            for (let i = 0; i < num; i++) await selectedOneLess(choice, row, newOptions);
        } else {
            await deselectObject(choice, row, newOptions);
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
export function addAllowedChoice(localChoice: AnyChoice, options: ChoiceOptions, direction: number) {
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
export function deselectEffectProc(localChoice: AnyChoice) {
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
                        stopTimer('bgmWaitTimer');

                        bgmVariables.bgmWaitTimer = window.setTimeout(() => {
                            if (!bgmVariables.bgmIsPlaying && wChoice.isActive) {
                                waitingBgmList.splice(idx, 1);
                                playBgm(wChoice, wId, 0, true, ++rt.requestId);
                            }
                            stopTimer('bgmWaitTimer');
                        }, 1000);
                    }
                }
            }
        }
    }

    if (localChoice.muteBgm) muteBgm(false);

    for (const [effect] of styleEffects(localChoice)) revertStyle(effect, localChoice.id);

    const { changeTemplatesList, changeToThisTemplate, changeWidthList, changeToThisWidth } = localChoice;
    if (localChoice.changeTemplates && changeTemplatesList && changeToThisTemplate) {
        for (const target of styledBy(changeTemplatesList, localChoice.changeAddonTemplate)) revertTemplate(target, localChoice.id);
    }
    if (localChoice.changeWidth && changeWidthList && changeToThisWidth) {
        for (const target of styledBy(changeWidthList)) revertWidth(target, localChoice.id);
    }
}
export function selectEffectProc(localChoice: AnyChoice, isLoad: boolean = false) {
    if (localChoice.setBgmIsOn && localChoice.bgmId) {
        const play = () => {
            if (!localChoice.bgmId) return;

            stopTimer('bgmWaitTimer');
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

    if (localChoice.muteBgm) muteBgm(true);

    for (const [effect, value] of styleEffects(localChoice)) applyStyle(effect, localChoice.id, value);

    const { changeTemplatesList, changeToThisTemplate, changeWidthList, changeToThisWidth } = localChoice;
    if (localChoice.changeTemplates && changeTemplatesList && changeToThisTemplate) {
        for (const target of styledBy(changeTemplatesList, localChoice.changeAddonTemplate)) applyTemplate(target, localChoice.id, changeToThisTemplate);
    }
    if (localChoice.changeWidth && changeWidthList && changeToThisWidth) {
        for (const target of styledBy(changeWidthList)) applyWidth(target, localChoice.id, changeToThisWidth);
    }
}
// hiddenContentsType -> the row flag that hides it.
const HIDDEN_FLAG: Record<string, string> = {
    '1': 'objectTitleRemoved', '2': 'objectImageRemoved', '3': 'objectTextRemoved', '4': 'objectScoreRemoved',
    '5': 'objectRequirementRemoved', '6': 'addonTitleRemoved', '7': 'addonImageRemoved', '8': 'addonTextRemoved',
    '9': 'unselAddonRemoved', '10': 'unmetAddonRemoved'
};
function setHiddenContent(localChoice: AnyChoice, hide: boolean) {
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
export const selectHideContent = (localChoice: AnyChoice) => setHiddenContent(localChoice, true);
export const deselectHideContent = (localChoice: AnyChoice) => setHiddenContent(localChoice, false);
export function selectScroll(localChoice: AnyChoice, options: ChoiceOptions) {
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
