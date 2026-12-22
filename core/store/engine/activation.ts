import { playSet } from './play-state';
import { get } from 'svelte/store';
import { type Choice, type SelectableAddon, type Row, type ChoiceOptions } from '../types';
import { DISABLED, ACTIVE, FULL } from '../constants';
import { wordMap, activatedMap, tmpActivatedMap, choiceMap, variableMap, rowMap, app, mdObjects, groupMap } from '../state/app.svelte';
import { musicPlayer, bgmVariables, waitingBgmList } from '../media/bgm.svelte';
import { rt } from '../state/runtime';
import { checkRequirements } from './requirements';
import { deleteDiscount, emptyDiscount, fillDiscount } from './discount';
import { setVariables } from './points';
import { cancelDelayProc, activateTempChoices, cancelPendingForcedDeselect, cancelPendingDeselect } from './selection-queue';
import { deselectHideContent, deactivateSelf } from './effects';
import { deselectQue, selectedOneMore, selectedOneLess, selectObject, deselectObject } from './select';
import { activateProc } from './load-build';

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
                playSet('words', word, 'replaceText', typeof cChoice.wordChangeDeselect === 'undefined' ? '' : cChoice.wordChangeDeselect);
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

            if (typeof variable !== 'undefined') playSet('variables', variable, 'isTrue', !variable.isTrue);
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
                    playSet('rows', aRow, 'allowedChoices', aRow.allowedChoices - aChoice.numbAddToAllowChoice);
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
                    const dc = score.discounts[k];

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
