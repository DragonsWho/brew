// Loading a build code: puts the saved choices back without their dialogs, sounds, delays and requirement checks.
import { playSet } from './play-state';
import { type Choice, type Row, type SelectableAddon, type ActivatedMap, type TempScore } from '../types';
import { ACTIVE, ADD, DISABLED, SUBTRACT } from '../constants';
import { SvelteMap } from 'svelte/reactivity';
import { activatedMap, app, choiceMap, groupMap, pointTypeMap, rowMap, tmpActivatedMap, variableMap, wordMap } from '../state/app.svelte';
import { checkRequirements } from './requirements';
import { selectDiscountOther } from './discount';
import { setVariables, selectCalculateScore, selectModifyPoint, setScoreValue } from './points';
import { addCount, cleanActivated, updateCount } from './activation';
import { activateTempChoices } from './selection-queue';
import { deselectMissingReq, selectEffectProc, selectHideContent } from './effects';
import { countsInRow } from './select';
import { duplicateRow } from '../editing/rows';

type AnyChoice = Choice | SelectableAddon;

// Build code: stored random score values of one choice, "<score index>:<value>" joined by /AND#.
// A bad index is skipped, a bad value reads as 0.
export function parseScoreValues(strRS: string): Map<number, number> {
    const strRSMap = new Map<number, number>();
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
    return strRSMap;
}

const decodeText = (s: string | undefined) => (s ?? '').replace(/\/CHAR#/g, ',');

/** One choice of a build code: `<id>[/ON#<uses>][/RS#<rolled scores>][/RND#<drawn choices>][/WORD#<text>][/IMG#<image>]`. */
function parseEntry(str: string) {
    const [beforeImg, img] = str.split('/IMG#');
    const [beforeWord, word] = beforeImg.split('/WORD#');
    const [beforeRnd, rnd] = beforeWord.split('/RND#');
    const [key, scores] = beforeRnd.split('/RS#');
    return { id: key.split('/ON#')[0], scores: parseScoreValues(scores ?? ''), drawn: rnd?.split('/AND#'), word: decodeText(word), img: decodeText(img) };
}

function loadScoreValues(localChoice: AnyChoice, values: Map<number, number>, isMul: boolean) {
    for (let i = 0; i < localChoice.scores.length; i++) {
        const score = localChoice.scores[i];
        const point = pointTypeMap.get(score.id);
        if (typeof point === 'undefined' || score.setValue) continue;

        if (values.has(i)) {
            score.value = values.get(i)!;
            score.setValue = true;
        } else {
            setScoreValue(point, score, isMul, isMul ? localChoice.multipleUseVariable : 0);
        }
    }
}

function allowChoices(localChoice: AnyChoice, direction: number) {
    if (!localChoice.addToAllowChoice || !localChoice.idOfAllowChoice || typeof localChoice.numbAddToAllowChoice === 'undefined') return;
    for (const id of localChoice.idOfAllowChoice) {
        const row = rowMap.get(id);
        if (row) playSet('rows', row, 'allowedChoices', row.allowedChoices + localChoice.numbAddToAllowChoice * direction);
    }
}

/** What the choice shows from its first use on (turnOn of select.ts), with the player's text and image. */
function loadShown(localChoice: AnyChoice, strWord: string, strImg: string) {
    if (localChoice.textfieldIsOn && typeof localChoice.idOfTheTextfieldWord !== 'undefined') {
        const word = wordMap.get(localChoice.idOfTheTextfieldWord);
        if (word) {
            if (localChoice.customTextfieldIsOn) localChoice.wordChangeSelect = strWord;
            playSet('words', word, 'replaceText', localChoice.wordChangeSelect || '');
        }
    }
    if (localChoice.isImageUpload) {
        localChoice.defaultImage = localChoice.image;
        localChoice.image = strImg;
    }
    if (localChoice.backpackBtnRequirement) app.btnBackpackIsOn = (app.btnBackpackIsOn ?? 0) + 1;
    if (localChoice.showAllAddons) app.showAllAddons = (app.showAllAddons ?? 0) + 1;
}

// Build-code load (load*): a forcing choice re-applies its "/ON#n" count to the forced target
// `reps` times (once per own use when the forcing choice is multi-use), then counts the activation.
// `force` false = "allow deselect": only the activation is counted.
function loadForced(target: AnyChoice, force: boolean, n: number, reps: number = 1) {
    if (force) {
        if (target.isSelectableMultiple && target.isMultipleUseVariable) {
            for (let r = 0; r < reps; r++) {
                for (let j = 0; j < Math.abs(n); j++) {
                    if (n > 0 && typeof target.numMultipleTimesMinus !== 'undefined') {
                        target.numMultipleTimesMinus++;
                    } else if (n < 0 && typeof target.numMultipleTimesPluss !== 'undefined') {
                        target.numMultipleTimesPluss--;
                    }
                }
            }
        }
        target.forcedActivated = true;
    }
    if (typeof target.activatedFrom === 'undefined') target.activatedFrom = 0;
    target.activatedFrom += 1;
}

/** The choices an "activate other choices" item (`<choice or group id>[/ON#n]`) names, and n. */
function targetsOf(item: string): [AnyChoice[], number] {
    const [id, n] = item.split('/ON#');
    const choice = choiceMap.get(id)?.choice;
    const choices = choice ? [choice] : (groupMap.get(id)?.elements ?? []).flatMap((e) => choiceMap.get(e)?.choice ?? []);
    return [choices, n === undefined ? 0 : parseInt(n)];
}

// "Activate other choices" of a loaded choice: targets already in the build are forced now (loadForced), the rest
// wait in tmpActivatedMap until they load.
function loadActivateOthers(localChoice: AnyChoice, activateThisChoice: string, activatedIds: Set<string>) {
    const force = !localChoice.isAllowDeselect;
    const reps = localChoice.isSelectableMultiple && localChoice.isMultipleUseVariable ? Math.abs(localChoice.multipleUseVariable) : 1;
    const list = activateThisChoice.split(',');
    const inBuild = (item: string) => activatedIds.has(item.split('/ON#')[0]);

    for (const item of list.filter(inBuild)) {
        const [targets, n] = targetsOf(item);
        for (const target of targets) loadForced(target, force, n, reps);
    }

    if (!force) return;
    for (const item of list.filter((item) => !inBuild(item))) {
        const [id, n] = item.split('/ON#');
        if (!choiceMap.has(id)) continue;

        const waiting = tmpActivatedMap.get(id);
        if (typeof waiting?.activatedFrom !== 'undefined') waiting.activatedFrom += 1;
        else tmpActivatedMap.set(id, {multiple: n === undefined ? 0 : parseInt(n), isAllowDeselect: false, activatedFrom: 1});
    }
}

/** Codes of old viewers do not say which choices were drawn: guess among those in the build, met requirements first. */
function guessDrawn(activateThisChoice: string, activatedIds: Set<string>) {
    const list = activateThisChoice.split(',').filter((item) => activatedIds.has(item.split('/ON#')[0]));
    for (let i = 0; i < list.length; i++) {
        const choice = choiceMap.get(list[i])?.choice;
        if (choice && !checkRequirements(choice.requireds)) list.push(...list.splice(i, 1));
    }
    return [...new Set(list.reverse())].reverse();
}

/** Forces the choices a random activation has drawn; `mark` separates id and count. */
function forceDrawn(localChoice: AnyChoice, drawn: string[], mark: string, activatedIds: Set<string>) {
    for (const item of drawn) {
        const [id, n] = item.split(mark);
        const target = choiceMap.get(id)?.choice;
        if (target) loadForced(target, !localChoice.isAllowDeselect && activatedIds.has(id), n === undefined ? 0 : parseInt(n));
    }
}

async function loadSelected(str: string, activatedIds: Set<string>) {
    const entry = parseEntry(str);
    const cMap = choiceMap.get(entry.id);
    if (typeof cMap === 'undefined') return;

    const localRow = cMap.row;
    const localChoice = cMap.choice;
    const tmpScores = new SvelteMap<string, number>();

    loadScoreValues(localChoice, entry.scores, false);

    localChoice.isActive = true;
    activatedMap.set(localChoice.id, {multiple: 0});
    if (countsInRow(localChoice)) localRow.currentChoices += 1;
    selectDiscountOther(localChoice);

    await selectCalculateScore(localChoice, tmpScores, {isMultiple: false, isPos: false, selNum: DISABLED});

    if (localChoice.duplicateRow) duplicateRow(localChoice);

    if (localChoice.isAutoActive) localChoice.forcedActivated = true;

    if (localChoice.activateOtherChoice && typeof localChoice.activateThisChoice !== 'undefined') {
        if (!localChoice.isActivateRandom || typeof localChoice.numActivateRandom === 'undefined') {
            loadActivateOthers(localChoice, localChoice.activateThisChoice, activatedIds);
        } else if (entry.drawn) {
            localChoice.activatedRandom = entry.drawn.filter((item) => activatedIds.has(item.split('/RON#')[0]));
            forceDrawn(localChoice, localChoice.activatedRandom, '/RON#', activatedIds);
        } else {
            localChoice.activatedRandom = guessDrawn(localChoice.activateThisChoice, activatedIds).slice(0, localChoice.numActivateRandom);
            forceDrawn(localChoice, localChoice.activatedRandom, '/ON#', activatedIds);
        }
    }

    selectModifyPoint(localChoice);
    selectEffectProc(localChoice, true);
    selectHideContent(localChoice);
    allowChoices(localChoice, ADD);
    loadShown(localChoice, entry.word, entry.img);
    tmpActivatedMap.delete(localChoice.id);

    await updateScores(localChoice, localRow, tmpScores, 0);
}

/** One use of a multi-use choice; the entry is the same for every use. */
async function loadOneMore(str: string, activatedIds: Set<string>) {
    const entry = parseEntry(str);
    const cMap = choiceMap.get(entry.id);
    if (typeof cMap === 'undefined') return;

    const localChoice = cMap.choice;
    const localRow = cMap.row;
    const tmpScores = new SvelteMap<string, number>();

    loadScoreValues(localChoice, entry.scores, true);

    const wasActive = localChoice.isActive;
    const isPos = localChoice.multipleUseVariable >= 0;
    const selNum = Math.abs(localChoice.multipleUseVariable);

    if (!localChoice.isActive) {
        localChoice.isActive = true;
        if (countsInRow(localChoice)) localRow.currentChoices += 1;
    }
    localChoice.multipleUseVariable++;
    activatedMap.set(localChoice.id, {multiple: localChoice.multipleUseVariable});
    if (isPos) selectDiscountOther(localChoice);

    await selectCalculateScore(localChoice, tmpScores, {isMultiple: true, isPos: isPos, selNum: selNum});

    if (isPos) {
        if (localChoice.duplicateRow) duplicateRow(localChoice);

        if (localChoice.activateOtherChoice && typeof localChoice.activateThisChoice !== 'undefined') {
            if (localChoice.isActivateRandom && typeof localChoice.numActivateRandom !== 'undefined') {
                loadDrawnOfUse(localChoice, localChoice.activateThisChoice, localChoice.numActivateRandom, entry.drawn, activatedIds);
            } else {
                loadActivateOthers(localChoice, localChoice.activateThisChoice, activatedIds);
            }
        }
    }

    allowChoices(localChoice, ADD);

    if (!wasActive) {
        setVariables(localChoice, true);
        selectEffectProc(localChoice, true);
        selectHideContent(localChoice);
        loadShown(localChoice, entry.word, entry.img);
    }

    const tmpAct = tmpActivatedMap.get(localChoice.id);
    if (typeof tmpAct !== 'undefined') {
        tmpAct.multiple -= 1;
        if (tmpAct.multiple === 0) tmpActivatedMap.delete(localChoice.id);
    }

    await updateScores(localChoice, localRow, tmpScores, 0);
}

/** Random activation of a multi-use choice: every use has drawn `perUse` choices. Without a record all are guessed at the first use. */
function loadDrawnOfUse(localChoice: AnyChoice, activateThisChoice: string, perUse: number, drawn: string[] | undefined, activatedIds: Set<string>) {
    if (typeof localChoice.activatedRandomMul === 'undefined') localChoice.activatedRandomMul = [];
    const use = localChoice.multipleUseVariable;

    if (drawn) {
        const from = (use - 1) * perUse;
        localChoice.activatedRandomMul.push(drawn.slice(from, 2 * from + perUse));
        forceDrawn(localChoice, localChoice.activatedRandomMul[use - 1], '/RON#', activatedIds);
    } else if (use === 1) {
        const list = guessDrawn(activateThisChoice, activatedIds);
        let from = 0;
        for (let i = 0; i < perUse; i++) {
            const size = list.length / (perUse * (i + 1)) < 1 ? list.length % (perUse * (i + 1)) : perUse;
            const part = list.slice(from, from + size);
            localChoice.activatedRandomMul.push(part);
            forceDrawn(localChoice, part.slice(0, Math.max(0, size - from)), '/ON#', activatedIds);
            from += size;
        }
    }
}

async function loadOneLess(localChoice: AnyChoice, localRow: Row) {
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

    allowChoices(localChoice, SUBTRACT);

    await updateScores(localChoice, localRow, tmpScores, 0);
}
async function updateScores(localChoice: AnyChoice, localRow: Row, tmpScores: TempScore, count: number, changedScores = new Set<string>()) {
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
                            await loadOneMore(strList[i], actList);
                        } else {
                            await loadOneLess(aChoice, cMap.row);
                        }
                    }
                } else {
                    if (!aChoice.isActive) await loadSelected(strList[i], actList);
                }
            } else {
                const variable = variableMap.get(baseId[0]);

                if (typeof variable !== 'undefined') {
                    playSet('variables', variable, 'isTrue', true);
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
