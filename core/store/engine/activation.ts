import { get } from 'svelte/store';
import { type Choice, type SelectableAddon, type Row, type ChoiceOptions, type TempScore, type ActivatedMap } from '../types';
import { DISABLED, ACTIVE, FULL, INACTIVE } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { wordMap, activatedMap, tmpActivatedMap, choiceMap, variableMap, rowMap, app, mdObjects, groupMap, pointTypeMap } from '../state/app.svelte';
import { musicPlayer, bgmVariables, waitingBgmList } from '../media/bgm.svelte';
import { snackbarVariables } from '../state/ui.svelte';
import { rt } from '../state/runtime';
import { checkRequirements } from './requirements';
import { deleteDiscount, emptyDiscount, fillDiscount } from './discount';
import { setVariables, setScoreValue } from './points';
import { cancelDelayProc, activateTempChoices, cancelPendingForcedDeselect, cancelPendingDeselect } from './selection-queue';
import { deselectHideContent, deactivateSelf } from './effects';
import { deselectQue, activateProc, selectedOneMore, selectedOneLess, selectObject, deselectObject } from './select';

export async function cleanActivated(isReset: boolean = true) {
    const autoActiveSet = new Set<string>();

    function deselectProc(cChoice: Choice | SelectableAddon) {
        delete cChoice.activatedRandom;
        delete cChoice.activatedRandomMul;

        deselectHideContent(cChoice);

        setVariables(cChoice, false);

        if (cChoice.textfieldIsOn && typeof cChoice.idOfTheTextfieldWord !== 'undefined' && typeof cChoice.wordChangeSelect !== 'undefined') {
            const word = wordMap.get(cChoice.idOfTheTextfieldWord);
            if (typeof word !== 'undefined') {
                word.replaceText = typeof cChoice.wordChangeDeselect === 'undefined' ? '' : cChoice.wordChangeDeselect;
            }
        }

        if (cChoice.isImageUpload) {
            if (typeof cChoice.defaultImage !== 'undefined') cChoice.image = cChoice.defaultImage;
        }

        if (typeof cChoice.initMultipleTimesMinus !== 'undefined') cChoice.numMultipleTimesMinus = cChoice.initMultipleTimesMinus;
        cChoice.multipleUseVariable = 0;
        cChoice.isActive = false;
        activatedMap.delete(cChoice.id);
    }

    function clearProc(cRow: Row, idx: number) {
        cRow.isEditModeOn = false;
        cRow.currentChoices = 0;
        cRow.index = idx;
        rt.isActivating = false;
        delete cRow.isSimpleEditMode;
        delete cRow.templateStack;
        delete cRow.widthStack;

        for (let i = 0; i < cRow.objects.length; i++) {
            const cChoice = cRow.objects[i];
            cChoice.index = i;
            delete cChoice.isEditModeOn;

            if (typeof cChoice.defaultTemplate !== 'undefined') {
                cChoice.template = cChoice.defaultTemplate
            }

            if (typeof cChoice.defaultWidth !== 'undefined') {
                cChoice.objectWidth = cChoice.defaultWidth;
            }

            if (cChoice.isAutoActive) {
                autoActiveSet.add(cChoice.id);
            }

            cChoice.isActive = false;
            cChoice.multipleUseVariable = 0;
            if (typeof cChoice.initMultipleTimesMinus !== 'undefined') cChoice.numMultipleTimesMinus = cChoice.initMultipleTimesMinus;
            delete cChoice.forcedActivated;
            delete cChoice.activatedFrom;
            delete cChoice.numDiscountChoices;
            delete cChoice.appliedDisChoices;
            delete cChoice.templateStack;
            delete cChoice.widthStack;

            for (let j = 0; j < cChoice.scores.length; j++) {
                const cScore = cChoice.scores[j];

                if (cChoice.isSelectableMultiple) {
                    delete cScore.isActiveMul;
                    delete cScore.isActiveMulMinus;
                    delete cScore.mulValue;
                } else {
                    delete cScore.isActive;
                }
                if (!cChoice.notDeselectedByClean) delete cScore.setValue;
                deleteDiscount(cScore);
            }

            for (let j = 0; j < cChoice.addons.length; j++) {
                const cAddon = cChoice.addons[j];

                if (!cAddon.isSelectable) continue;
                if (typeof cAddon.defaultTemplate !== 'undefined') {
                    cAddon.template = cAddon.defaultTemplate
                }

                if (typeof cAddon.defaultWidth !== 'undefined') {
                    cAddon.addonWidth = cAddon.defaultWidth;
                }

                if (cAddon.isAutoActive) {
                    autoActiveSet.add(cAddon.id);
                }

                cAddon.isActive = false;
                cAddon.multipleUseVariable = 0;
                delete cAddon.forcedActivated;
                delete cAddon.activatedFrom;
                delete cAddon.numDiscountChoices;
                delete cAddon.appliedDisChoices;
                delete cAddon.templateStack;
                delete cAddon.widthStack;

                for (let k = 0; k < cAddon.scores.length; k++) {
                    const cScore = cAddon.scores[k];

                    if (cAddon.isSelectableMultiple) {
                        delete cScore.isActiveMul;
                        delete cScore.isActiveMulMinus;
                        delete cScore.mulValue;
                    } else {
                        delete cScore.isActive;
                    }
                    if (!cAddon.notDeselectedByClean) delete cScore.setValue;
                    deleteDiscount(cScore);
                }
            }
        }
    }

    cancelDelayProc();
    tmpActivatedMap.clear();
    deselectQue.clear();
    deactivateSelf.clear();
    const reactivateCode: string[] = [];
    if (musicPlayer) {
        const player = get(musicPlayer);

        if (player) {
            player.stop();
        }
    }
    if (bgmVariables.bgmFadeInterval !== 0) {
        window.clearInterval(bgmVariables.bgmFadeInterval);
        bgmVariables.bgmFadeInterval = 0;
    }
    if (bgmVariables.bgmTitleInterval !== 0) {
        window.clearInterval(bgmVariables.bgmTitleInterval);
        bgmVariables.bgmTitleInterval = 0;
    }
    if (bgmVariables.bgmPlayInterval !== 0) {
        window.clearInterval(bgmVariables.bgmPlayInterval);
        bgmVariables.bgmPlayInterval = 0;
    }
    bgmVariables.lastFadeTime = 0;
    bgmVariables.isFadingOut = false;
    bgmVariables.bgmTitle = 'No Audio Title';
    bgmVariables.curBgmTime = 0;
    bgmVariables.curBgmLength = 0;
    if (bgmVariables.bgmWaitTimer !== 0) {
        window.clearTimeout(bgmVariables.bgmWaitTimer);
        bgmVariables.bgmWaitTimer = 0;
    }
    if (rt.tempEffectTimer !== 0) {
        window.clearTimeout(rt.tempEffectTimer);
        rt.tempEffectTimer = 0;
    }
    waitingBgmList.splice(0);

    for (const [id] of activatedMap) {
        const cMap = choiceMap.get(id);
        if (typeof cMap === 'undefined') {
            const variable = variableMap.get(id);

            if (typeof variable !== 'undefined') variable.isTrue = !variable.isTrue;
            activatedMap.delete(id);
            continue;
        }

        const aChoice = cMap.choice;

        if (aChoice.notDeselectedByClean) {
            let text = id;
            let fText = '';
            let rnd: string[] = [];

            if (aChoice.isSelectableMultiple) {
                text += `/ON#${aChoice.multipleUseVariable}`;

                for (let i = 0; i < aChoice.scores.length; i++) {
                    const score = aChoice.scores[i];

                    if (score.isRandom && score.setValue) {
                        rnd.push(`${i}:${score.value}`);
                    }
                }

                if (rnd.length > 0) {
                    text += `/RS#${rnd.join('/AND#')}`;
                }

                if (aChoice.activateOtherChoice && aChoice.activateThisChoice && (!aChoice.isAllowDeselect || aChoice.activateAfterReset)) {
                    if (aChoice.isActivateRandom) {
                        if (aChoice.activatedRandomMul) {
                            text += `/RND#${aChoice.activatedRandomMul.flat(2).join('/AND#').replace(/\/ON#/g, '/RON#')}`;
                            fText = aChoice.activatedRandomMul.flat(2).join(',');
                        }
                    } else {
                        fText = aChoice.activateThisChoice;
                    }
                }
            } else {
                for (let i = 0; i < aChoice.scores.length; i++) {
                    const score = aChoice.scores[i];

                    if (score.isRandom && score.setValue) {
                        rnd.push(`${i}:${score.value}`);
                    }
                }

                if (rnd.length > 0) {
                    text += `/RS#${rnd.join('/AND#')}`;
                }

                if (aChoice.activateOtherChoice && aChoice.activateThisChoice && (!aChoice.isAllowDeselect || aChoice.activateAfterReset)) {
                    if (aChoice.isActivateRandom) {
                        if (aChoice.activatedRandom) {
                            text += `/RND#${aChoice.activatedRandom.join('/AND#').replace(/\/ON#/g, '/RON#')}`;
                            fText = aChoice.activatedRandom.join(',');
                        }
                    } else {
                        fText = aChoice.activateThisChoice;
                    }
                }
            }
            if (aChoice.textfieldIsOn && aChoice.customTextfieldIsOn && typeof aChoice.wordChangeSelect !== 'undefined') {
                text += `/WORD#${aChoice.wordChangeSelect.replace(/,/g, '/CHAR#')}`;
            }
            
            if (aChoice.isImageUpload && aChoice.image !== aChoice.defaultImage) {
                text += `/IMG#${aChoice.image.replace(/,/g, '/CHAR#')}`;
            }

            reactivateCode.push(text);
            if (fText !== '') reactivateCode.push(fText);
        }

        delete aChoice.multiplyPointtypeIsOnCheck;
        delete aChoice.startingSumAtMultiply;
        delete aChoice.dividePointtypeIsOnCheck;
        delete aChoice.startingSumAtDivide;
        delete aChoice.numDiscountChoices;
        delete aChoice.appliedDisChoices;
        
        if (aChoice.addToAllowChoice && typeof aChoice.idOfAllowChoice !== 'undefined' && typeof aChoice.numbAddToAllowChoice !== 'undefined') {
            for (let i = 0; i < aChoice.idOfAllowChoice.length; i++) {
                const aRow = rowMap.get(aChoice.idOfAllowChoice[i]);
                if (typeof aRow !== 'undefined') {
                    aRow.allowedChoices -= aChoice.numbAddToAllowChoice;
                }
            }
        }

        if (aChoice.muteBgm && musicPlayer) {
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
    }

    for (let i = 0; i < app.pointTypes.length; i++) {
        const point = app.pointTypes[i];

        point.startingSum = point.initValue;
    }

    for (let i = 0; i < app.rows.length; i++) {
        const cRow = app.rows[i];
        
        clearProc(cRow, i);
    }

    for (let i = 0; i < app.backpack.length; i++) {
        const cRow = app.backpack[i];

        clearProc(cRow, i);
    }

    if (typeof app.defaultBgColor !== 'undefined') {
        app.styling.backgroundColor = app.defaultBgColor;
        delete app.defaultBgColor;
    }
    if (typeof app.defaultBgImage !== 'undefined') {
        app.styling.backgroundImage = app.defaultBgImage;
        delete app.defaultBgImage;
    }
    if (typeof app.defaultBarBgColor !== 'undefined') {
        app.styling.barBackgroundColor = app.defaultBarBgColor;
        delete app.defaultBarBgColor;
    }
    if (typeof app.defaultBarIconColor !== 'undefined') {
        app.styling.barIconColor = app.defaultBarIconColor;
        delete app.defaultBarIconColor;
    }
    if (typeof app.defaultBarTextColor !== 'undefined') {
        app.styling.barTextColor = app.defaultBarTextColor;
        delete app.defaultBarTextColor;
    }
    delete app.bgColorStack;
    delete app.bgImageStack;
    delete app.barBgColorStack;
    delete app.barIconColorStack;
    delete app.barTextColorStack;
    app.btnBackpackIsOn = 0;
    app.showAllAddons = 0;
    app.isMute = false;
    app.curVolume = 100;

    if (musicPlayer) {
        const player = get(musicPlayer);

        if (player && typeof player.unMute === 'function') {
            try {
                player.unMute();
            } catch (err) {
                console.error(err);
            }
        }
    }

    mdObjects.splice(0);

    const keys = [...activatedMap.keys()];

    for (let i = 0; i < keys.length; i++) {
        const cMap = choiceMap.get(keys[i]);

        if (typeof cMap === 'undefined') continue;
        const aChoice = cMap.choice;

        delete aChoice.forcedActivated;
        delete aChoice.activatedFrom;
        delete aChoice.numDiscountChoices;
        delete aChoice.appliedDisChoices;
        deselectProc(aChoice);
    }

    for (let i = 0; i < keys.length; i++) {
        const cMap = choiceMap.get(keys[i]);

        if (typeof cMap !== 'undefined') {
            const aChoice = cMap.choice;
            activatedMap.delete(aChoice.id);
        } else {
            activatedMap.delete(keys[i]);
        }
    }

    if (autoActiveSet.size > 0) {
        for (const id of autoActiveSet) {
            const cMap = choiceMap.get(id);
            if (typeof cMap === 'undefined') continue;
            
            const aChoice = cMap.choice;
            tmpActivatedMap.set(aChoice.id, {multiple: 0});
        }
    }
    
    if (isReset) {
        await activateTempChoices({linkedObjects: []});
        if (reactivateCode.length > 0) {
            await activateProc(reactivateCode.join(','));
        }
    }
}
export async function selectForceActivate(localChoice: Choice | SelectableAddon, fChoice: Choice | SelectableAddon, fRow: Row, num: number, options: ChoiceOptions, signal?: AbortSignal, onStepCompleted?: () => void) {
    if (signal?.aborted) return;
    if (fChoice.isNotSelectable && localChoice.isNotActiveUnselectable) return;

    options.isLinked = false;
    options.isForced = true;
    options.isAllowDeselect = localChoice.isAllowDeselect;

    if (fChoice.activateOtherChoice && typeof fChoice.activateThisChoice !== 'undefined' && options.linkedObjects.indexOf(localChoice.id) === -1 && fChoice.activateThisChoice.split(',').some(item => item.split('/ON#')[0] === localChoice.id)) {
        options.linkedObjects.push(localChoice.id);
        options.isLinked = true;
    }
    if (fChoice.isSelectableMultiple) {
        if (fChoice.isMultipleUseVariable && typeof fChoice.numMultipleTimesMinus !== 'undefined' && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
            const canceledSteps = await cancelPendingForcedDeselect(localChoice.id, fChoice.id);
            if (signal?.aborted) return;
            if (typeof canceledSteps !== 'undefined') {
                const restoreOptions = { ...options, isOverDlg: true, isOverImg: true };

                if (num > 0) {
                    for (let i = 0; i < canceledSteps; i++) {
                        if (signal?.aborted) break;

                        let didApply = false;

                        await selectedOneMore(fChoice, fRow, restoreOptions, signal, () => { didApply = true; onStepCompleted?.(); });

                        if (!didApply) break;
                    }
                } else if (num < 0) {
                    for (let i = 0; i < canceledSteps; i++) {
                        if (signal?.aborted) break;

                        if (!options.isAllowDeselect) {
                            fChoice.numMultipleTimesPluss -= 1;
                            fChoice.numMultipleTimesMinus -= 1;
                        }

                        const before = fChoice.multipleUseVariable;

                        await selectedOneLess(fChoice, fRow, restoreOptions, signal);

                        if (before === fChoice.multipleUseVariable) break;
                    }
                }
            } else {
                if (num > 0) {
                    for (let i = 0; i < num; i++) {
                        await selectedOneMore(fChoice, fRow, options, signal, onStepCompleted);
                    }
                } else if (num < 0) {
                    for (let i = 0; i > (num * -1); i++) {
                        await selectedOneLess(fChoice, fRow, options);
                    }
                }
            }
        }
    } else {
        if (!fChoice.isActive) {
            await selectObject(fChoice, fRow, options, signal);
        } else {
            cancelPendingDeselect(fChoice.id);
            if (!options.isAllowDeselect) {
                fChoice.forcedActivated = true;
                if (typeof fChoice.activatedFrom === 'undefined') fChoice.activatedFrom = 0;
                fChoice.activatedFrom += 1;
            }
        }
    }
}
export async function deselectTempActivate(localChoice: Choice | SelectableAddon, fChoice: Choice | SelectableAddon, num: number) {
    const tmpAct = tmpActivatedMap.get(fChoice.id);
    if (typeof tmpAct === 'undefined') return;
    
    let tmpNum = 0;

    if (fChoice.isSelectableMultiple && fChoice.isMultipleUseVariable) {
        tmpNum = tmpAct.multiple - num;
        if (tmpNum === 0) {
            tmpActivatedMap.delete(fChoice.id);
        } else {
            tmpActivatedMap.set(fChoice.id, {...tmpAct, multiple: tmpNum, isAllowDeselect: localChoice.isAllowDeselect || false});
        }
    } else {
        if (typeof tmpAct.activatedFrom !== 'undefined') {
            tmpAct.activatedFrom -= 1;
        }
        if (typeof fChoice.activatedFrom !== 'undefined') {
            fChoice.activatedFrom -= 1;
            if (fChoice.activatedFrom === 0) delete fChoice.activatedFrom;
        }
        if (!tmpAct.activatedFrom && !fChoice.isAutoActive) {
            tmpActivatedMap.delete(fChoice.id);
        }
    }
}
export async function deselectForceActivate(localChoice: Choice | SelectableAddon, fChoice: Choice | SelectableAddon, fRow: Row, num: number, options: ChoiceOptions, signal?: AbortSignal, onStepCompleted?: () => void) {
    if (signal?.aborted) return;

    options.isOverDlg = true;
    options.isOverImg = true;
    if (fChoice.activateOtherChoice && typeof fChoice.activateThisChoice !== 'undefined' && options.linkedObjects.indexOf(localChoice.id) === -1 && fChoice.activateThisChoice.split(',').some(item => item.split('/ON#')[0] === localChoice.id)) {
        options.linkedObjects.push(localChoice.id);
    }
    if (fChoice.isActive) {
        if (fChoice.isSelectableMultiple) {
            if (fChoice.isMultipleUseVariable && typeof fChoice.numMultipleTimesMinus !== 'undefined' && typeof fChoice.numMultipleTimesPluss !== 'undefined') {
                if (num > 0) {
                    for (let i = 0; i < num; i++) {
                        if (signal?.aborted) break;

                        const before = fChoice.multipleUseVariable;

                        if (!localChoice.isAllowDeselect) fChoice.numMultipleTimesMinus -= 1;
                        if (!localChoice.isNotDeactivate) {
                            await selectedOneLess(fChoice, fRow, options, signal);
                        }
                        if (before !== fChoice.multipleUseVariable) {
                            onStepCompleted?.();
                        } else if (!localChoice.isAllowDeselect && !localChoice.isNotDeactivate) {
                            fChoice.numMultipleTimesMinus += 1;
                        }
                        if (signal?.aborted) break;
                    }
                } else if (num < 0) {
                    for (let i = 0; i > (num * -1); i++) {
                        if (signal?.aborted) break;

                        const before = fChoice.multipleUseVariable;

                        if (!localChoice.isAllowDeselect) fChoice.numMultipleTimesPluss += 1;
                        if (!localChoice.isNotDeactivate) {
                            await selectedOneMore(fChoice, fRow, options, signal);
                        }
                        if (before !== fChoice.multipleUseVariable) {
                            onStepCompleted?.();
                        } else if (!localChoice.isAllowDeselect && !localChoice.isNotDeactivate) {
                            fChoice.numMultipleTimesMinus -= 1;
                        }
                        if (signal?.aborted) break;
                    }
                }
            }
        } else {
            if (typeof fChoice.activatedFrom !== 'undefined') {
                fChoice.activatedFrom -= 1;
                if (fChoice.activatedFrom <= 0 || options.linkedObjects.indexOf(localChoice.id) !== -1) {
                    delete fChoice.activatedFrom;
                    delete fChoice.forcedActivated;
                    if (!localChoice.isNotDeactivate) {
                        await deselectObject(fChoice, fRow, options);
                    }
                }
            } else {
                delete fChoice.forcedActivated;
                if (!localChoice.isNotDeactivate && fChoice.isActive) {
                    await deselectObject(fChoice, fRow, options);
                }
            }
        }
    } else {
        await deselectTempActivate(localChoice, fChoice, num);
    }
}
export async function selectForceRandomActivate(localChoice: Choice | SelectableAddon, options: ChoiceOptions) {
    if (typeof localChoice.activateThisChoice !== 'undefined') {
        let forceList = localChoice.activateThisChoice.split(',');
        let listMap = new Map<string, number>();
        for (let i = 0; i < forceList.length; i++) {
            let [key, val = '0'] = forceList[i].split('/ON#');
            let num = parseInt(val);
            let group = groupMap.get(key);
            if (typeof group !== 'undefined') {
                for (let j = 0; j < group.elements.length; j++) {
                    const cMap = choiceMap.get(group.elements[j]);

                    if (typeof cMap !== 'undefined') {
                        const gChoice = cMap.choice;
                        const reqCheck = gChoice.isSelectableMultiple && gChoice.isMultipleUseVariable && typeof gChoice.numMultipleTimesPluss !== 'undefined' && gChoice.numMultipleTimesPluss >= gChoice.multipleUseVariable + num && !gChoice.isInfoRow && !gChoice.isNotSelectable && checkRequirements(gChoice.requireds);
                        if (!activatedMap.has(gChoice.id) || reqCheck) {
                            listMap.set(gChoice.id, num);
                        }
                    }
                }
            } else {
                const cMap = choiceMap.get(key);

                if (typeof cMap !== 'undefined') {
                    const lChoice = cMap.choice;
                    const reqCheck = lChoice.isSelectableMultiple && lChoice.isMultipleUseVariable && typeof lChoice.numMultipleTimesPluss !== 'undefined' && lChoice.numMultipleTimesPluss >= lChoice.multipleUseVariable + num && !lChoice.isInfoRow && !lChoice.isNotSelectable && checkRequirements(lChoice.requireds);

                    if (!activatedMap.has(key) || reqCheck) {
                        listMap.set(key, num);
                    }
                }
            }
        }
        let listArray = [...listMap.keys()];
        let actNum = Math.min(listArray.length, localChoice.numActivateRandom || 0);
        let repeatNum = actNum;
        for (let i = listArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [listArray[i], listArray[j]] = [listArray[j], listArray[i]];
        }
        let result: string[] = [];
        for (let i = 0; i < actNum;) {
            const id = listArray[i];
            const cMap = choiceMap.get(id);
            if (typeof cMap !== 'undefined') {
                const rndRow = cMap.row;
                const rndChoice = cMap.choice;
                const choiceNum = listMap.get(id) || 0;
                const rndNum = rndChoice.multipleUseVariable;

                await selectForceActivate(localChoice, rndChoice, rndRow, choiceNum, options);
                if (!rndChoice.isActive || (rndChoice.isSelectableMultiple && rndChoice.isMultipleUseVariable && rndChoice.multipleUseVariable === rndNum)) {
                    if (result.length < actNum && listArray.length > repeatNum) {
                        listArray[i] = listArray[repeatNum++];
                        if (typeof rndChoice.activatedFrom !== 'undefined') {
                            rndChoice.activatedFrom -= 1;
                            if (rndChoice.activatedFrom === 0) tmpActivatedMap.delete(rndChoice.id);
                        }
                        continue;
                    } else {
                        break;
                    }
                }
                let item = choiceNum > 0 ? `${id}/ON#${choiceNum}` : id;
                result.push(item);
            }
            i++;
        }
        
        if (localChoice.isSelectableMultiple) {
            if (typeof localChoice.activatedRandomMul === 'undefined') localChoice.activatedRandomMul = [];
            localChoice.activatedRandomMul[localChoice.multipleUseVariable - 1] = [...result];
        } else {
            localChoice.activatedRandom = [...result];
        }
    }
}
export async function removeCount(localChoice: Choice | SelectableAddon, dChoice: Choice | SelectableAddon) {
    if (typeof dChoice.appliedDisChoices === 'undefined') return;
    
    const idx = dChoice.appliedDisChoices.indexOf(localChoice.id);
    if (idx === DISABLED) return;

    dChoice.appliedDisChoices.splice(idx, 1);
    const dList = new Set(dChoice.appliedDisChoices);
    const nList = new Set();
    if (dChoice.isDisChoices) {
        if (typeof dChoice.discountRows !== 'undefined') {
            for (let i = 0; i < dChoice.discountRows.length; i++) {
                const tRow = rowMap.get(dChoice.discountRows[i]);
                if (typeof tRow !== 'undefined') {
                    for (let j = 0; j < tRow.objects.length; j++) {
                        const tChoice = tRow.objects[j];
                        if (!dList.has(tChoice.id) || (tChoice.isSelectableMultiple && dChoice.countPerSelection)) {
                            await emptyDiscount(dChoice, tChoice);
                            nList.add(tChoice.id);
                        }
                    }
                }
            }
        }
        if (typeof dChoice.discountChoices !== 'undefined') {
            for (let i = 0; i < dChoice.discountChoices.length; i++) {
                const cMap = choiceMap.get(dChoice.discountChoices[i]);
                if (typeof cMap !== 'undefined') {
                    const tChoice = cMap.choice;

                    if (!nList.has(tChoice.id) && !dList.has(tChoice.id) || (tChoice.isSelectableMultiple && dChoice.countPerSelection)) {
                        await emptyDiscount(dChoice, tChoice);
                    }
                }
            }
        }
    } else {
        if (typeof dChoice.discountGroups !== 'undefined') {
            for (let i = 0; i < dChoice.discountGroups.length; i++) {
                const groupData = groupMap.get(dChoice.discountGroups[i]);
                if (typeof groupData !== 'undefined') {
                    for (let j = 0; j < groupData.elements.length; j++) {
                        const cMap = choiceMap.get(groupData.elements[j]);
                        if (typeof cMap !== 'undefined') {
                            const tChoice = cMap.choice;

                            if (!dList.has(tChoice.id) || (tChoice.isSelectableMultiple && dChoice.countPerSelection)) {
                                await emptyDiscount(dChoice, tChoice);
                            }
                        }
                    }
                }
            }
        }
    }
}
export async function addCount(localChoice: Choice | SelectableAddon, dChoice: Choice | SelectableAddon) {
    if (!dChoice.discountCount) return;

    let count = dChoice.discountCount * (dChoice.isSelectableMultiple && dChoice.isMultipleUseVariable ? dChoice.multipleUseVariable : 1);
    
    if (typeof dChoice.appliedDisChoices === 'undefined') dChoice.appliedDisChoices = [];

    if (!localChoice.isSelectableMultiple && dChoice.appliedDisChoices.indexOf(localChoice.id) !== DISABLED) return;

    if (localChoice.isSelectableMultiple && dChoice.countPerSelection) {
        if (dChoice.appliedDisChoices.length < count && dChoice.appliedDisChoices.filter(id => id === localChoice.id).length < localChoice.multipleUseVariable) dChoice.appliedDisChoices.push(localChoice.id);
    } else {
        if (dChoice.appliedDisChoices.indexOf(localChoice.id) !== DISABLED) return;
        dChoice.appliedDisChoices.push(localChoice.id);
    }

    if (dChoice.appliedDisChoices.length < count) return;

    const dList = new Set(dChoice.appliedDisChoices);
    const nList = new Set();
    if (dChoice.isDisChoices) {
        if (typeof dChoice.discountRows !== 'undefined') {
            for (let i = 0; i < dChoice.discountRows.length; i++) {
                const tRow = rowMap.get(dChoice.discountRows[i]);
                if (typeof tRow !== 'undefined') {
                    for (let j = 0; j < tRow.objects.length; j++) {
                        const tChoice = tRow.objects[j];
                        if (!dList.has(tChoice.id) || (tChoice.isSelectableMultiple && dChoice.countPerSelection)) {
                            await fillDiscount(dChoice, tChoice);
                            nList.add(tChoice.id);
                        }
                    }
                }
            }
        }
        if (typeof dChoice.discountChoices !== 'undefined') {
            for (let i = 0; i < dChoice.discountChoices.length; i++) {
                const cMap = choiceMap.get(dChoice.discountChoices[i]);
                if (typeof cMap !== 'undefined') {
                    const tChoice = cMap.choice;

                    if (!nList.has(tChoice.id) && !dList.has(tChoice.id) || (tChoice.isSelectableMultiple && dChoice.countPerSelection)) {
                        await fillDiscount(dChoice, tChoice);
                    }
                }
            }
        }
    } else {
        if (typeof dChoice.discountGroups !== 'undefined') {
            for (let i = 0; i < dChoice.discountGroups.length; i++) {
                const groupData = groupMap.get(dChoice.discountGroups[i]);
                if (typeof groupData !== 'undefined') {
                    for (let j = 0; j < groupData.elements.length; j++) {
                        const cMap = choiceMap.get(groupData.elements[j]);
                        if (typeof cMap !== 'undefined') {
                            const tChoice = cMap.choice;

                            if (!dList.has(tChoice.id) || (tChoice.isSelectableMultiple && dChoice.countPerSelection)) {
                                await fillDiscount(dChoice, tChoice);
                            }
                        }
                    }
                }
            }
        }
    }
}
export async function updateCount(localChoice: Choice | SelectableAddon, dChoice: Choice | SelectableAddon) {
    if (typeof dChoice.appliedDisChoices === 'undefined') return;

    let totalNum = 0;
    let appliedNum = 0;

    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        if (typeof score.discounts === 'undefined' || score.discounts.length === 0) continue;

        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
            for (let j = localChoice.multipleUseVariable - 1; j >= 0; j--) {
                if (!score.isActiveMul) break;
                if (!score.isActiveMul[j]) continue;

                for (let k = 0; k < score.discounts.length; k++) {
                    const dc = score.discounts[j];

                    if (dc.id === dChoice.id) {
                        if (dc.state === ACTIVE) appliedNum += 1;
                        if (dc.state === FULL && dc.count !== DISABLED) {
                            const dMap = choiceMap.get(dc.id);
                            if (typeof dMap === 'undefined') continue;

                            const dChoice = dMap.choice;
                            if (typeof dChoice.appliedDisChoices === 'undefined' || !dChoice.countPerSelection) continue;

                            const count = dChoice.appliedDisChoices.filter(id => id === localChoice.id).length;
                            if (count > j) appliedNum += 1;
                        }
                        totalNum += 1;
                    }
                }
            }
        } else {
            if (!score.isActive) continue;
            for (let j = 0; j < score.discounts.length; j++) {
                const dc = score.discounts[j];

                if (dc.id === dChoice.id) {
                    if (dc.state === ACTIVE) appliedNum += 1;
                    totalNum += 1;
                }
            }
        }
    }

    if (appliedNum === totalNum) await removeCount(localChoice, dChoice);
}
export async function deselectUpdateScore(localChoice: Choice | SelectableAddon, localRow: Row, tmpScores: TempScore, count: number, changedScores = new Set<string>(), scoreUpdate: string[] = [], options: ChoiceOptions) {
    const activated = Array.from(activatedMap.keys());
    const newOptions = {...options};
    newOptions.isOverDlg = true;
    newOptions.isOverImg = true;

    for (let i = 0; i < activated.length; i++) {
        const id = activated[i];
        const cMap = choiceMap.get(id);
        if (typeof cMap === 'undefined') continue;

        const aRow = cMap.row;
        const aChoice = cMap.choice;
        if (!aChoice.isActive) continue;

        const thisTmpScores = new SvelteMap<string, number>();
        const addSet = new Set<Choice | SelectableAddon>();
        const removeSet = new Set<Choice | SelectableAddon>();
        let isChanged = false;
        for (let j = 0; j < aChoice.scores.length; j++) {
            const aScore = aChoice.scores[j];
            if (aScore.isNotRecalculateSelf && localChoice.id === id) continue;
            if (aScore.isNotRecalculatable && localChoice.id !== id) continue;

            const point = pointTypeMap.get(aScore.id);
            if (typeof point === 'undefined') continue;

            const isActive = aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable ? true : aScore.isActive;

            if (aScore.isChangeDiscount && isActive && typeof aScore.tmpDisScore !== 'undefined' && localChoice.id !== aChoice.id) {
                if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                    let mul = aChoice.multipleUseVariable;
                    let isChangedMul = false;
                    let totalScore = 0;

                    if (aScore.discounts && aScore.discounts.length > 0) {
                        for (let k = 0; k < aScore.discounts.length; k++) {
                            const dc = aScore.discounts[k];
                            if (dc.state !== INACTIVE) {
                                const dMap = choiceMap.get(dc.id);

                                if (typeof dMap !== 'undefined') {
                                    const dChoice = dMap.choice;

                                    if (typeof dChoice.appliedDisChoices !== 'undefined' && dChoice.countPerSelection) {
                                        const count = dChoice.appliedDisChoices.filter(id => id === aChoice.id).length;
                                        if (count === 0) continue;
                                        mul = count;
                                        break;
                                    }
                                }
                            }
                        }
                    } else if (typeof aScore.discountNum !== 'undefined') {
                        mul = aScore.discountNum;
                        delete aScore.discountNum;
                    }
                    for (let k = mul - 1; k >= 0; k--) {
                        if (!aChoice.isActive || !aScore.isActiveMul) break;
                        if (!aScore.isActiveMul[k]) continue;
                        let tmpScore = aScore.multiplyByTimes ? aScore.tmpDisScore * (k + 1) : aScore.tmpDisScore;
                        if (point.belowZeroNotAllowed && point.startingSum + tmpScore < 0) {
                            if (aChoice.forcedActivated) {
                                aChoice.numMultipleTimesMinus--;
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
                            isChangedMul = true;
                            break;
                        } else {
                            point.startingSum += tmpScore;
                            totalScore += tmpScore;
                            isChangedMul = true;
                        }
                    }

                    delete aScore.isChangeDiscount;
                    delete aScore.tmpDisScore;

                    if (!aChoice.isActive) break;

                    thisTmpScores.set(aScore.id, totalScore);

                    if (isChangedMul) {
                        isChanged = localChoice.id !== aChoice.id;
                    }
                } else if (!aChoice.isSelectableMultiple) {
                    if (point.belowZeroNotAllowed && point.startingSum + aScore.tmpDisScore < 0) {
                        if (aChoice.forcedActivated) {
                            delete aChoice.forcedActivated;
                            tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                        }
                        await deselectObject(aChoice, aRow, newOptions);
                    } else {
                        point.startingSum += aScore.tmpDisScore;
                        thisTmpScores.set(aScore.id, aScore.tmpDisScore);
                        delete aScore.isChangeDiscount;
                        delete aScore.tmpDisScore;
                    }

                    if (!aChoice.isActive) break;

                    isChanged = localChoice.id !== aChoice.id;
                }

                if (isChanged) {
                    if (aScore.appliedDiscount && typeof aScore.discounts !== 'undefined') {
                        for (let k = 0; k < aScore.discounts.length; k++) {
                            const dc = aScore.discounts[k];

                            if (dc.state === ACTIVE && dc.count !== DISABLED) {
                                const cMap = choiceMap.get(dc.id);

                                if (typeof cMap !== 'undefined') {
                                    const dChoice = cMap.choice;

                                    if (!deselectQue.has(dChoice.id)) addSet.add(dChoice);
                                }
                            }
                        }
                    }
                }
            } else {
                delete aScore.isChangeDiscount;
                delete aScore.tmpDisScore;
            }
            if (!changedScores.has(aScore.idx)) {
                const hasScore = localChoice.scores.length > 0;
                let scoreLeng = localChoice.scores.length || 1;
                if (localChoice.id === aChoice.id && localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                    scoreLeng = 0;
                }
                for (let k = 0; k < scoreLeng; k++) {
                    if (!aChoice.isActive) break;

                    const lScore = hasScore ? localChoice.scores[k] : null;
                    const tmpScore = lScore ? (thisTmpScores.get(lScore.id) || tmpScores.get(lScore.id) || 0) : 0;
                    const lPoint = lScore ? pointTypeMap.get(lScore.id) : null;
                    if (hasScore && !lPoint) continue;

                    const afterDeselected = checkRequirements(aScore.requireds);
                    const tmpActivated = new SvelteMap<string, ActivatedMap>([...activatedMap].map(([key, value]) => [key, {...value}]));
                    const isMultiple = localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable;
                    if (isMultiple) {
                        if (localChoice.multipleUseVariable === -1) {
                            tmpActivated.delete(localChoice.id);
                            localRow.currentChoices -= 1;
                        } else {
                            tmpActivated.set(localChoice.id, {multiple: localChoice.multipleUseVariable + 1});
                            if (localChoice.multipleUseVariable === 0) {
                                localRow.currentChoices += 1;
                                setVariables(localChoice, true, tmpActivated);
                            }
                        }
                    } else {
                        tmpActivated.set(localChoice.id, {multiple: 0});
                        localRow.currentChoices += 1;
                        setVariables(localChoice, true, tmpActivated);
                    }
                    if (lPoint) lPoint.startingSum += tmpScore;
                    const beforeDeselected = checkRequirements(aScore.requireds, tmpActivated);
                    if (isMultiple) {
                        if (localChoice.multipleUseVariable === -1) {
                            localRow.currentChoices += 1;
                        } else if (localChoice.multipleUseVariable === 0) {
                            localRow.currentChoices -= 1;
                            setVariables(localChoice, false, tmpActivated);
                        }
                    } else {
                        localRow.currentChoices -= 1;
                        setVariables(localChoice, false, tmpActivated);
                    }
                    if (lPoint) lPoint.startingSum -= tmpScore;
                    if (beforeDeselected === afterDeselected) continue;

                    if (!aScore.setValue) setScoreValue(point, aScore, aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable, aChoice.multipleUseVariable);
                    let scoreVal = aScore.appliedDiscount && typeof aScore.discountScore !== 'undefined' ? aScore.discountScore : aScore.value;
                    if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && aScore.discounts && typeof aScore.discountScore !== 'undefined') {
                        for (let l = 0; l < aScore.discounts.length; l++) {
                            const dc = aScore.discounts[l];
                            if (dc.state !== FULL || dc.count === DISABLED) continue;

                            const dMap = choiceMap.get(dc.id);
                            if (typeof dMap === 'undefined') continue;

                            const dChoice = dMap.choice;
                            if (typeof dChoice.appliedDisChoices === 'undefined' || !dChoice.countPerSelection) continue;

                            const appliedNum = dChoice.appliedDisChoices.filter(id => id === aChoice.id).length;
                            if (appliedNum > 0) scoreVal = aScore.discountScore;
                        }
                    }
                    scoreVal = point.allowFloat ? scoreVal : Math.floor(scoreVal);
                    if (beforeDeselected) {
                        if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                            const mul = aChoice.multipleUseVariable;

                            for (let l = mul - 1; l >= 0; l--) {
                                if (typeof aScore.isActiveMul === 'undefined') break;
                                if (!aScore.isActiveMul[l]) continue;

                                const sValue = aScore.multiplyByTimes ? scoreVal * (l + 1) : scoreVal;
                                if (point.belowZeroNotAllowed && point.startingSum + sValue < 0) {
                                    if (aChoice.forcedActivated) {
                                        aChoice.numMultipleTimesMinus--;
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
                                    break;
                                } else {
                                    point.startingSum += sValue;
                                    thisTmpScores.set(aScore.id, sValue);
                                    aScore.isActiveMul[l] = false;
                                }
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (aScore.isActive) {
                                if (point.belowZeroNotAllowed && point.startingSum + scoreVal < 0) {
                                    if (aChoice.forcedActivated) delete aChoice.forcedActivated;
                                    await deselectObject(aChoice, aRow, newOptions);
                                } else {
                                    point.startingSum += scoreVal;
                                    thisTmpScores.set(aScore.id, scoreVal);
                                    delete aScore.isActive;
                                }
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

                                const sValue = aScore.multiplyByTimes ? scoreVal * (l + 1) : scoreVal;
                                if (point.belowZeroNotAllowed && point.startingSum + sValue < 0) {
                                    if (aChoice.forcedActivated) {
                                        aChoice.numMultipleTimesMinus--;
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
                                    break;
                                } else {
                                    point.startingSum -= sValue;
                                    thisTmpScores.set(aScore.id, sValue);
                                    aScore.isActiveMul[l] = true;
                                }
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (!aScore.isActive) {
                                if (point.belowZeroNotAllowed && point.startingSum - scoreVal < 0) {
                                    if (aChoice.forcedActivated) {
                                        delete aChoice.forcedActivated;
                                        tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                                    }
                                    await deselectObject(aChoice, aRow, newOptions);
                                } else {
                                    point.startingSum -= scoreVal;
                                    thisTmpScores.set(aScore.id, scoreVal);
                                    aScore.isActive = true;
                                }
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
                    if (!aChoice.isActive) break;
                }
            }
            if (!isChanged) {
                if (aScore.useExpression) {
                    const oldVal = aScore.value;

                    setScoreValue(point, aScore, aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable, aChoice.multipleUseVariable - 1);
                    if (oldVal !== aScore.value) {
                        let expVal = oldVal - aScore.value;
                        if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                            const mul = aChoice.multipleUseVariable;

                            for (let l = mul - 1; l >= 0; l--) {
                                if (typeof aScore.isActiveMul !== 'undefined' && aScore.isActiveMul[l]) {
                                    const sValue = aScore.multiplyByTimes ? expVal * (l + 1) : expVal;
                                    if (point.belowZeroNotAllowed && point.startingSum + sValue < 0) {
                                        if (aChoice.forcedActivated) {
                                            aChoice.numMultipleTimesMinus--;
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
                                        isChanged = true;
                                        changedScores.add(aScore.idx);
                                        break;
                                    } else {
                                        point.startingSum += sValue;
                                        thisTmpScores.set(aScore.id, sValue);
                                        isChanged = true;
                                        changedScores.add(aScore.idx);
                                    }
                                }
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (aScore.isActive) {
                                if (point.belowZeroNotAllowed && point.startingSum + expVal < 0) {
                                    if (aChoice.forcedActivated) {
                                        delete aChoice.forcedActivated;
                                        tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                                    }
                                    await deselectObject(aChoice, aRow, newOptions);
                                } else {
                                    point.startingSum += expVal;
                                    thisTmpScores.set(aScore.id, expVal);
                                }
                                isChanged = true;
                                changedScores.add(aScore.idx);
                            }
                        }
                    }
                }
            }
            if (aScore.discounts && aScore.discounts.length === 0) deleteDiscount(aScore);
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

                await addCount(aChoice, dChoice);
            }
        }
        if (isChanged) {
            if (!aChoice.hideScoreUpdate && aChoice.title !== '') {
                scoreUpdate.length === 0 ? scoreUpdate.push(`Scores Updated On: ${aChoice.title}`) : scoreUpdate.push(`, ${aChoice.title}`);
            }
            await deselectUpdateScore(aChoice, aRow, thisTmpScores, count + 1, changedScores, scoreUpdate, options);
        }
    }
    if (count === 0) {
        if (scoreUpdate.length > 0 && !app.hideScoresUpdated) {
            const tempDiv = document.createElement('div');
    
            tempDiv.innerHTML = scoreUpdate.join('');
            snackbarVariables.labelText = tempDiv.textContent || '';
            snackbarVariables.isOpen = true;
        }
        scoreUpdate.splice(0);
    }
}
export async function selectUpdateScore(localChoice: Choice | SelectableAddon | null, localRow: Row, tmpScores: TempScore, count: number, changedScores = new Set<string>(), scoreUpdate: string[] = [], options: ChoiceOptions) {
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
        const newOptions = {...options};
        newOptions.isOverDlg = true;
        newOptions.isOverImg = true;

        let isChanged = false;
        if (localChoice && localChoice.useDiscountCount && !localChoice.appliedDisChoices) localChoice.appliedDisChoices = [];
        for (let j = 0; j < aChoice.scores.length; j++) {
            const aScore = aChoice.scores[j];
            if (localChoice) {
                if (aScore.isNotRecalculateSelf && localChoice.id === id) continue;
                if (aScore.isNotRecalculatable && localChoice.id !== id) continue;
            }

            const point = pointTypeMap.get(aScore.id);
            if (typeof point === 'undefined') continue;

            const isActive = aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable ? true : aScore.isActive;
            
            if (aScore.appliedDiscount && aScore.isChangeDiscount && isActive && typeof aScore.tmpDisScore !== 'undefined' && localChoice && localChoice.id !== aChoice.id) {
                if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                    let mul = aChoice.multipleUseVariable;
                    let isChangedMul = false;
                    let totalScore = 0;

                    if (aScore.discounts && aScore.discounts.length > 0) {
                        for (let k = 0; k < aScore.discounts.length; k++) {
                            const dc = aScore.discounts[k];
                            if (dc.state !== INACTIVE) {
                                const dMap = choiceMap.get(dc.id);

                                if (typeof dMap !== 'undefined') {
                                    const dChoice = dMap.choice;

                                    if (typeof dChoice.discountCount !== 'undefined' && dChoice.countPerSelection) {
                                        mul = Math.min(mul, dChoice.discountCount);
                                        break;
                                    }
                                    if (dc.state === ACTIVE && !dChoice.countPerSelection && typeof aScore.discountNum !== 'undefined') {
                                        mul = aScore.discountNum;
                                        delete aScore.discountNum;
                                        break;
                                    }
                                }
                            }
                        }
                    }
                    for (let k = mul - 1; k >= 0; k--) {
                        if (aChoice.isActive && aScore.isActiveMul && aScore.isActiveMul[k]) {
                            let tmpScore = aScore.multiplyByTimes ? aScore.tmpDisScore * (k + 1) : aScore.tmpDisScore;
                            if (point.belowZeroNotAllowed && point.startingSum + tmpScore < 0) {
                                if (aChoice.forcedActivated) {
                                    aChoice.numMultipleTimesMinus--;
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
                                isChangedMul = true;
                                break;
                            } else {
                                point.startingSum += tmpScore;
                                totalScore += tmpScore;
                                isChangedMul = true;
                            }
                        }
                    }

                    if (isChangedMul) {
                        isChanged = true;
                    }

                    thisTmpScores.set(aScore.id, totalScore);
                } else if (!aChoice.isSelectableMultiple) {
                    if (point.belowZeroNotAllowed && point.startingSum + aScore.tmpDisScore < 0) {
                        if (aChoice.forcedActivated) {
                            delete aChoice.forcedActivated;
                            tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                        }
                        await deselectObject(aChoice, aRow, options);
                    } else {
                        point.startingSum += aScore.tmpDisScore;
                        thisTmpScores.set(aScore.id, aScore.tmpDisScore);
                    }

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

            if (typeof aScore.discounts !== 'undefined' && aScore.discounts.length === 0) deleteDiscount(aScore);

            if (!aChoice.isActive) break;

            let isChangedExp = false;
            let expVal = aScore.value;
            if (aScore.useExpression && !changedScores.has(aScore.idx)) {
                const oldVal = aScore.value;

                setScoreValue(point, aScore, aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable, aChoice.multipleUseVariable - 1);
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
                    const tmpScore = lScore ? (thisTmpScores.get(lScore.id) || tmpScores.get(lScore.id) || 0) : 0;
                    const lPoint = lScore ? pointTypeMap.get(lScore.id) : null;
                    const rPoint = !localChoice ? pointTypeMap.get(tmpScores.keys().next().value || '') : null;
                    const tmpPoint = rPoint ? tmpScores.values().next().value || 0 : 0;
                    if (hasScore && !lPoint) continue;

                    const afterSelected = checkRequirements(aScore.requireds);
                    const tmpActivated = new SvelteMap<string, ActivatedMap>([...activatedMap].map(([key, value]) => [key, {...value}]));
                    if (localChoice) {
                        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                            if (localChoice.multipleUseVariable === 0) {
                                tmpActivated.set(localChoice.id, {multiple: localChoice.multipleUseVariable - 1});
                                localRow.currentChoices += 1;
                            } else if (localChoice.multipleUseVariable === 1) {
                                localRow.currentChoices -= 1;
                                tmpActivated.delete(localChoice.id);
                                setVariables(localChoice, false, tmpActivated);
                            } else {
                                tmpActivated.set(localChoice.id, {multiple: localChoice.multipleUseVariable - 1});
                            }
                        } else {
                            tmpActivated.delete(localChoice.id);
                            localRow.currentChoices -= 1;
                            setVariables(localChoice, false, tmpActivated);
                        }
                        if (lPoint) lPoint.startingSum += tmpScore;
                    } else if (rPoint) {
                        rPoint.startingSum -= tmpPoint;
                    }
                    const beforeSelected = checkRequirements(aScore.requireds, tmpActivated);
                    if (localChoice) {
                        if (localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable) {
                            if (localChoice.multipleUseVariable === 0) {
                                localRow.currentChoices -= 1;
                            } else if (localChoice.multipleUseVariable === 1) {
                                localRow.currentChoices += 1;
                                setVariables(localChoice, true, tmpActivated);
                            }
                        } else {
                            localRow.currentChoices += 1;
                            setVariables(localChoice, true, tmpActivated);
                        }
                        if (lPoint) lPoint.startingSum -= tmpScore;
                    } else if (rPoint) {
                        rPoint.startingSum += tmpPoint;
                    }
                    if (beforeSelected === afterSelected) continue;

                    if (!aScore.setValue) setScoreValue(point, aScore, aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable, aChoice.multipleUseVariable - 1);
                    let scoreVal = aScore.discountIsOn && typeof aScore.discountScore !== 'undefined' && aScore.appliedDiscount ? aScore.discountScore : aScore.value;
                    scoreVal = point.allowFloat ? scoreVal : Math.floor(scoreVal);
                    if (beforeSelected) {
                        if (aChoice.isSelectableMultiple && aChoice.isMultipleUseVariable && typeof aChoice.numMultipleTimesMinus !== 'undefined') {
                            const mul = aChoice.multipleUseVariable;
                            
                            for (let l = mul - 1; l >= 0; l--) {
                                if (typeof aScore.isActiveMul === 'undefined') break;
                                if (!aScore.isActiveMul[l]) continue;
                                if (localChoice && localChoice.id === aChoice.id && l < mul - 1) break;

                                if (aScore.discounts && typeof aScore.discountScore !== 'undefined') {
                                    for (let m = 0; m < aScore.discounts.length; m++) {
                                        const dc = aScore.discounts[m];
                                        if (dc.state !== FULL || dc.count === DISABLED) continue;

                                        const dMap = choiceMap.get(dc.id);
                                        if (typeof dMap === 'undefined') continue;

                                        const dChoice = dMap.choice;
                                        if (typeof dChoice.appliedDisChoices === 'undefined' || !dChoice.countPerSelection) continue;

                                        const appliedNum = dChoice.appliedDisChoices.filter(id => id === aChoice.id).length;
                                        if (appliedNum > l) {
                                            scoreVal = aScore.discountScore;
                                            scoreVal = point.allowFloat ? scoreVal : Math.floor(scoreVal);
                                            break;
                                        }
                                    }
                                }

                                const sValue = aScore.multiplyByTimes ? scoreVal * (l + 1) : scoreVal;
                                if (point.belowZeroNotAllowed && point.startingSum + sValue < 0) {
                                    if (aChoice.forcedActivated) {
                                        aChoice.numMultipleTimesMinus--;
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
                                    break;
                                } else {
                                    point.startingSum += sValue;
                                    thisTmpScores.set(aScore.id, sValue);
                                    aScore.isActiveMul[l] = false;
                                }
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (aScore.isActive) {
                                if (point.belowZeroNotAllowed && point.startingSum + scoreVal < 0) {
                                    if (aChoice.forcedActivated) {
                                        delete aChoice.forcedActivated;
                                        tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                                    }
                                    await deselectObject(aChoice, aRow, newOptions);
                                } else {
                                    point.startingSum += scoreVal;
                                    thisTmpScores.set(aScore.id, scoreVal);
                                    delete aScore.isActive;
                                }
                            }
                        }
                        if (aScore.setValue) delete aScore.setValue;
                        if (aScore.appliedDiscount && typeof aScore.discounts !== 'undefined') {
                            for (let k = 0; k < aScore.discounts.length; k++) {
                                const dc = aScore.discounts[k];
                                if (dc.count === DISABLED || dc.state === INACTIVE) continue;

                                const cMap = choiceMap.get(dc.id);

                                if (typeof cMap !== 'undefined') {
                                    const dChoice = cMap.choice;

                                    if (!addSet.has(dChoice)) {
                                        removeSet.add(dChoice);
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
                                if (localChoice && localChoice.id === aChoice.id && l < mul - 1) break;

                                if (aScore.discounts && typeof aScore.discountScore !== 'undefined') {
                                    for (let m = 0; m < aScore.discounts.length; m++) {
                                        const dc = aScore.discounts[m];
                                        if (dc.state !== FULL || dc.count === DISABLED) continue;

                                        const dMap = choiceMap.get(dc.id);
                                        if (typeof dMap === 'undefined') continue;

                                        const dChoice = dMap.choice;
                                        if (typeof dChoice.appliedDisChoices === 'undefined' || !dChoice.countPerSelection) continue;

                                        const appliedNum = dChoice.appliedDisChoices.filter(id => id === aChoice.id).length;
                                        if (appliedNum > l) {
                                            scoreVal = aScore.discountScore;
                                            scoreVal = point.allowFloat ? scoreVal : Math.floor(scoreVal);
                                            break;
                                        }
                                    }
                                }
                                const sValue = aScore.multiplyByTimes ? scoreVal * (l + 1) : scoreVal;
                                if (point.belowZeroNotAllowed && point.startingSum + sValue < 0) {
                                    if (aChoice.forcedActivated) {
                                        aChoice.numMultipleTimesMinus--;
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
                                    break;
                                } else {
                                    point.startingSum -= sValue;
                                    thisTmpScores.set(aScore.id, sValue);
                                    aScore.isActiveMul[l] = true;
                                }
                            }
                        } else if (!aChoice.isSelectableMultiple) {
                            if (!aScore.isActive) {
                                if (point.belowZeroNotAllowed && point.startingSum - scoreVal < 0) {
                                    if (aChoice.forcedActivated) {
                                        delete aChoice.forcedActivated;
                                        tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                                    }
                                    await deselectObject(aChoice, aRow, newOptions);
                                } else {
                                    point.startingSum -= scoreVal;
                                    thisTmpScores.set(aScore.id, scoreVal);
                                    aScore.isActive = true;
                                }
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
                        if (typeof aScore.isActiveMul === 'undefined') break;
                        if (!aScore.isActiveMul[l]) continue;

                        const sValue = aScore.multiplyByTimes ? expVal * (l + 1) : expVal;
                        isChanged = true;
                        changedScores.add(aScore.idx);
                        if (point.belowZeroNotAllowed && point.startingSum + sValue < 0) {
                            if (aChoice.forcedActivated) {
                                aChoice.numMultipleTimesMinus--;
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
                            break;
                        } else {
                            point.startingSum += sValue;
                            thisTmpScores.set(aScore.id, sValue);
                        }
                    }
                } else if (!aChoice.isSelectableMultiple) {
                    if (aScore.isActive) {
                        if (point.belowZeroNotAllowed && point.startingSum + expVal < 0) {
                            if (aChoice.forcedActivated) {
                                delete aChoice.forcedActivated;
                                tmpActivatedMap.set(aChoice.id, {multiple: aChoice.multipleUseVariable, activatedFrom: aChoice.activatedFrom});
                            }
                            await deselectObject(aChoice, aRow, newOptions);
                        } else {
                            point.startingSum += expVal;
                            thisTmpScores.set(aScore.id, expVal);
                        }
                        isChanged = true;
                        changedScores.add(aScore.idx);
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

                await addCount(aChoice, dChoice);
            }
        }
        if (isChanged) {
            if (!aChoice.hideScoreUpdate && aChoice.title !== '') {
                scoreUpdate.length === 0 ? scoreUpdate.push(`Scores Updated On: ${aChoice.title}`) : scoreUpdate.push(`, ${aChoice.title}`);
            }
            await selectUpdateScore(aChoice, aRow, thisTmpScores, count + 1, changedScores, scoreUpdate, options);
        }
    }
    if (count === 0) {
        if (scoreUpdate.length > 0 && !app.hideScoresUpdated) {
            const tempDiv = document.createElement('div');
    
            tempDiv.innerHTML = scoreUpdate.join('');
            snackbarVariables.labelText = tempDiv.textContent || '';
            snackbarVariables.isOpen = true;
        }
        scoreUpdate.splice(0);
    }
}
