import { playSet } from './play-state';
import { get } from 'svelte/store';
import { type Row, type ChoiceOptions } from '../types';
import { DISABLED, ACTIVE, FULL } from '../constants';
import { wordMap, activatedMap, tmpActivatedMap, choiceMap, variableMap, rowMap, app, mdObjects, groupMap } from '../state/app.svelte';
import { musicPlayer, bgmVariables, waitingBgmList, muteBgm, stopTimer } from '../media/bgm.svelte';
import { rt } from '../state/runtime';
import { resetWidth } from '../layout/width';
import { resetTemplate } from '../styling/styling';
import { checkRequirements } from './requirements';
import { deleteDiscount, emptyDiscount, fillDiscount } from './discount';
import { forgetModifiers, setVariables } from './points';
import { cancelDelayProc, activateTempChoices, cancelPendingForcedDeselect, cancelPendingDeselect } from './selection-queue';
import { clearStyles, deselectHideContent, deactivateSelf } from './effects';
import { type AnyChoice, discountedBy, inGroup, isCounted, named } from './targets';
import { deselectQue, selectedOneMore, selectedOneLess, selectObject, deselectObject } from './select';
import { activateProc } from './load-build';
import { talks } from './talk';

export async function cleanActivated(isReset: boolean = true) {
    const autoActiveSet = new Set<string>();
    talks.clear();

    function deselectProc(cChoice: AnyChoice) {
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

    function clearChoice(choice: AnyChoice) {
        resetTemplate(choice);
        resetWidth(choice);
        if (choice.isAutoActive) autoActiveSet.add(choice.id);

        choice.isActive = false;
        choice.multipleUseVariable = 0;
        if (!choice.isSelectable && typeof choice.initMultipleTimesMinus !== 'undefined') choice.numMultipleTimesMinus = choice.initMultipleTimesMinus;
        delete choice.forcedActivated;
        delete choice.activatedFrom;
        delete choice.numDiscountChoices;
        delete choice.appliedDisChoices;

        for (const score of choice.scores) {
            if (choice.isSelectableMultiple) {
                delete score.isActiveMul;
                delete score.isActiveMulMinus;
                delete score.mulValue;
            } else {
                delete score.isActive;
            }
            delete score.paid;
            if (!choice.notDeselectedByClean) delete score.setValue;
            deleteDiscount(score);
        }
    }

    function clearRow(row: Row, index: number) {
        row.isEditModeOn = false;
        row.currentChoices = 0;
        row.index = index;
        rt.isActivating = false;
        delete row.isSimpleEditMode;
        resetTemplate(row);
        resetWidth(row);

        row.objects.forEach((choice, i) => {
            choice.index = i;
            delete choice.isEditModeOn;
            clearChoice(choice);
            for (const addon of choice.addons) if (addon.isSelectable) clearChoice(addon);
        });
    }

    cancelDelayProc();
    tmpActivatedMap.clear();
    deselectQue.clear();
    deactivateSelf.clear();
    const reactivateCode: string[] = [];
    get(musicPlayer)?.stop();
    stopTimer('bgmFadeInterval');
    stopTimer('bgmTitleInterval');
    stopTimer('bgmPlayInterval');
    bgmVariables.lastFadeTime = 0;
    bgmVariables.isFadingOut = false;
    bgmVariables.bgmTitle = 'No Audio Title';
    bgmVariables.curBgmTime = 0;
    bgmVariables.curBgmLength = 0;
    stopTimer('bgmWaitTimer');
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
            const isMultiple = aChoice.isSelectableMultiple;
            let text = isMultiple ? `${id}/ON#${aChoice.multipleUseVariable}` : id;
            let fText = '';

            const rolled = aChoice.scores.flatMap((score, i) => score.isRandom && score.setValue ? [`${i}:${score.value}`] : []);
            if (rolled.length > 0) text += `/RS#${rolled.join('/AND#')}`;

            if (aChoice.activateOtherChoice && aChoice.activateThisChoice && (!aChoice.isAllowDeselect || aChoice.activateAfterReset)) {
                const drawn = isMultiple ? aChoice.activatedRandomMul?.flat(2) : aChoice.activatedRandom;
                if (!aChoice.isActivateRandom) {
                    fText = aChoice.activateThisChoice;
                } else if (drawn) {
                    text += `/RND#${drawn.join('/AND#').replace(/\/ON#/g, '/RON#')}`;
                    fText = drawn.join(',');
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

        forgetModifiers(aChoice);
        delete aChoice.numDiscountChoices;
        delete aChoice.appliedDisChoices;
        
        if (aChoice.addToAllowChoice && typeof aChoice.idOfAllowChoice !== 'undefined' && typeof aChoice.numbAddToAllowChoice !== 'undefined') {
            for (let i = 0; i < aChoice.idOfAllowChoice.length; i++) {
                const aRow = rowMap.get(aChoice.idOfAllowChoice[i]);
                if (typeof aRow !== 'undefined') {
                    const uses = isCounted(aChoice) ? aChoice.multipleUseVariable : 1; // each of them has added (known-issues #48)
                    playSet('rows', aRow, 'allowedChoices', aRow.allowedChoices - aChoice.numbAddToAllowChoice * uses);
                }
            }
        }
    }

    for (const point of app.pointTypes) point.startingSum = point.initValue;
    app.rows.forEach(clearRow);
    app.backpack.forEach(clearRow);
    clearStyles();
    app.btnBackpackIsOn = 0;
    app.showAllAddons = 0;
    app.curVolume = 100;
    muteBgm(false);
    mdObjects.splice(0);

    for (const id of [...activatedMap.keys()]) {
        const choice = choiceMap.get(id)?.choice;
        if (choice) deselectProc(choice);
        activatedMap.delete(id);
    }

    for (const id of autoActiveSet) if (choiceMap.has(id)) tmpActivatedMap.set(id, {multiple: 0});

    if (isReset) {
        await activateTempChoices({linkedObjects: []});
        if (reactivateCode.length > 0) {
            await activateProc(reactivateCode.join(','));
        }
        await takeAtStart();
    }
}
/** Takes the cards that are taken when the game begins, as far as they can be; one may open the way for another. */
export async function takeAtStart() {
    const waiting = new Set([...choiceMap.values()].filter(({ choice }) => choice.isTakenAtStart && !choice.isAutoActive));
    for (let left = -1; waiting.size && waiting.size !== left;) {
        left = waiting.size;
        for (const at of waiting) {
            const { choice, row } = at;
            // Nothing is asked and nobody waits before the first click: such cards come as they do with a build.
            if (choice.isActive) waiting.delete(at);
            else if (!checkRequirements(choice.requireds)) continue;
            else if (choice.customTextfieldIsOn || choice.confirmIsOn || choice.isImageUpload || choice.isSelectDelayed || choice.isFadeTransition) await activateProc(startEntry(choice));
            else if (choice.isSelectableMultiple) await selectedOneMore(choice, row, { linkedObjects: [] });
            else await selectObject(choice, row, { linkedObjects: [] });
            if (choice.isActive) waiting.delete(at);
        }
    }
}
const inCode = (text: string) => text.replace(/,/g, '/CHAR#');
const startEntry = (choice: AnyChoice) => choice.id + (choice.isSelectableMultiple ? '/ON#1' : '') + (choice.customTextfieldIsOn ? `/WORD#${inCode(choice.wordChangeSelect ?? '')}` : '')
    + (choice.isImageUpload ? `/IMG#${inCode(choice.image ?? '')}` : '');
const activates = (by: AnyChoice, choice: AnyChoice) => by.activateOtherChoice && by.activateThisChoice?.split(',').some((item) => item.split('/ON#')[0] === choice.id);

// "/ON#-1" (a number below zero) selects and takes back nothing, as in upstream.
export async function selectForceActivate(localChoice: AnyChoice, fChoice: AnyChoice, fRow: Row, num: number, options: ChoiceOptions, signal?: AbortSignal, onStepCompleted?: () => void) {
    if (signal?.aborted) return;
    if (fChoice.isNotSelectable && localChoice.isNotActiveUnselectable) return;

    options.isLinked = false;
    options.isForced = true;
    options.isAllowDeselect = localChoice.isAllowDeselect;

    if (activates(fChoice, localChoice) && options.linkedObjects.indexOf(localChoice.id) === -1) {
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
                }
            } else {
                if (num > 0) {
                    for (let i = 0; i < num; i++) {
                        await selectedOneMore(fChoice, fRow, options, signal, onStepCompleted);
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
export async function deselectTempActivate(localChoice: AnyChoice, fChoice: AnyChoice, num: number) {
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
export async function deselectForceActivate(localChoice: AnyChoice, fChoice: AnyChoice, fRow: Row, num: number, options: ChoiceOptions, signal?: AbortSignal, onStepCompleted?: () => void) {
    if (signal?.aborted) return;

    options.isOverDlg = true;
    options.isOverImg = true;
    if (activates(fChoice, localChoice) && options.linkedObjects.indexOf(localChoice.id) === -1) {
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
export async function selectForceRandomActivate(localChoice: AnyChoice, options: ChoiceOptions) {
    if (typeof localChoice.activateThisChoice !== 'undefined') {
        let forceList = localChoice.activateThisChoice.split(',');
        let listMap = new Map<string, number>();
        for (const item of forceList) {
            const [id, n = '0'] = item.split('/ON#');
            const uses = parseInt(n);
            for (const { choice } of groupMap.has(id) ? inGroup(id) : named(id)) {
                const hasUsesLeft = choice.isSelectableMultiple && choice.isMultipleUseVariable && typeof choice.numMultipleTimesPluss !== 'undefined'
                    && choice.numMultipleTimesPluss >= choice.multipleUseVariable + uses && !choice.isInfoRow && !choice.isNotSelectable && checkRequirements(choice.requireds);
                if (!activatedMap.has(choice.id) || hasUsesLeft) listMap.set(choice.id, uses);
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
export async function removeCount(localChoice: AnyChoice, dChoice: AnyChoice) {
    if (typeof dChoice.appliedDisChoices === 'undefined') return;
    
    const idx = dChoice.appliedDisChoices.indexOf(localChoice.id);
    if (idx === DISABLED) return;

    dChoice.appliedDisChoices.splice(idx, 1);
    const dList = new Set(dChoice.appliedDisChoices);
    for (const { choice, again } of discountedBy(dChoice)) {
        const perUse = choice.isSelectableMultiple && dChoice.countPerSelection;
        if (perUse || (!again && !dList.has(choice.id))) await emptyDiscount(dChoice, choice);
    }
}
export async function addCount(localChoice: AnyChoice, dChoice: AnyChoice) {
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
    for (const { choice, again } of discountedBy(dChoice)) {
        const perUse = choice.isSelectableMultiple && dChoice.countPerSelection;
        if (perUse || (!again && !dList.has(choice.id))) await fillDiscount(dChoice, choice);
    }
}
export async function updateCount(localChoice: AnyChoice, dChoice: AnyChoice) {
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
