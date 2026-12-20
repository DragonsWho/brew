import { type Requireds } from '../types';
import { POINT, NUMBER } from '../constants';
import { appHooks } from '../state/app-hooks';
import { appVersion, externalImages, hasAvif, defaultApp, activatedMap, pointTypeMap, rowMap, choiceMap, groupMap, globalReqMap, wordMap, variableMap, rowDesignMap, objectDesignMap, mdObjects, scoreSet, sfxMap, app } from '../state/app.svelte';
import { musicPlayer, bgmVariables, bgmPlayer } from '../media/bgm.svelte';
import { buildAbortController, buildAutoSave } from '../persist/saves.svelte';
import { rt } from '../state/runtime';
import { generateId, checkDupId } from '../text/labels';
import { initPrivateStyling, initStyling, initFilterStyling, applyCustomCSS } from '../styling/styling';
import { audioBuffers, loadSfx } from '../media/sfx';
import { cleanActivated } from '../engine/activation';
import { loadActivated } from '../engine/select';
import { keysToRemove, isDataURL, isAvif } from './schema';

function compareVersion(oldVersion: string | null = '1.18.9', currentVersion: string = appVersion) {
    const oldVer = oldVersion || '1.18.9';

    const isOldBeta = oldVer.endsWith('-beta');
    const isCurBeta = currentVersion.endsWith('-beta');

    const oldParts = oldVer.replace(/-beta$/, '').split('.').map(Number);
    const curParts = currentVersion.replace(/-beta$/, '').split('.').map(Number);

    const length = Math.max(oldParts.length, curParts.length);

    for (let i = 0; i < length; i++) {
        const oldNum = oldParts[i] || 0;
        const curNum = curParts[i] || 0;

        if (oldNum > curNum) return 1;
        if (oldNum < curNum) return -1;
    }

    if (isOldBeta !== isCurBeta) {
        return isOldBeta ? -1 : 1;
    }

    return 0;
}
export function migrateReq(req: Requireds, oldVersion: string | null = '1.18.9') {
    function migrateComparison(cReq: Requireds) {
        if (cReq.type === 'points' || cReq.type === 'pointCompare' || cReq.type === 'selFromGroups' || cReq.type === 'selFromRows' || cReq.type === 'selFromWhole') {
            if (cReq.type === 'selFromRows' || cReq.type === 'selFromGroups' || cReq.type === 'selFromWhole') {
                const operatorMap: Record<string, string> = {
                    '1': '2',
                    '2': '3',
                    '3': '4',
                    '4': '6'
                };

                if (typeof cReq.selNum !== 'undefined') {
                    cReq.reqPoints = cReq.selNum;
                }

                if (typeof cReq.selFromOperators !== 'undefined') {
                    cReq.operator = operatorMap[cReq.selFromOperators];
                } else {
                    cReq.operator = '1';
                }
            }
            if (typeof cReq.cmpType === 'undefined') {
                if (cReq.type === 'pointCompare') {
                    cReq.cmpType = POINT;
                } else {
                    cReq.cmpType = NUMBER;
                }
            }
            if (typeof cReq.more !== 'undefined') {
                for (let i = 0; i < cReq.more.length; i++) {
                    const more = cReq.more[i];

                    if (more.type === 'id') {
                        more.cmpType = POINT;
                    } else if (more.type === 'points') {
                        more.cmpType = NUMBER;
                    }
                }
            }
        } else if (cReq.type === 'or') {
            if (typeof cReq.orRequireds !== 'undefined') {
                for (let i = 0; i < cReq.orRequireds.length; i++) {
                    const orReq = cReq.orRequireds[i];

                    migrateComparison(orReq);
                }
            }
        }
        if (typeof cReq.requireds !== 'undefined') {
            for (let i = 0; i < cReq.requireds.length; i++) {
                const rReq = cReq.requireds[i];

                migrateComparison(rReq);
            }
        }
    }
    if (compareVersion(oldVersion, '2.11.0') === -1) {
        migrateComparison(req);
    }
}
export async function initializeApp(tempApp: any) {
    // Editor: several projects per session, so drop the previous one's media and selections first.
    if (appHooks.profile === 'editor') {
        musicPlayer.set(null);
        audioBuffers.clear();
        rt.audioContext = null;
        rt.initPromise = null;
        await cleanActivated(false);
        if (typeof tempApp.useTextEditor === 'undefined') tempApp.useTextEditor = false;
    }
    const keys = Object.keys(tempApp);

    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];

        if (keysToRemove.indexOf(key) !== -1) {
            delete tempApp[key];
        } else if (Array.isArray(tempApp[key])) {
            if (key === 'rows' || key === 'backpack') {
                for (let i = 0; i < tempApp[key].length; i++) {
                    const kRow = tempApp[key][i];

                    kRow.index = i;
                    if (key === 'backpack') {
                        kRow.isBackpack = true;
                    }
                    initPrivateStyling(kRow, true);
                    if (typeof kRow.styling !== 'undefined') {
                        initStyling(kRow.styling, typeof tempApp.version === 'undefined' || tempApp.version === '2.0.0-beta');
                    }

                    if (typeof kRow.rowDesignGroups !== 'undefined') {
                        for (let j = 0; j < kRow.rowDesignGroups.length; j++) {
                            if (typeof kRow.rowDesignGroups[j] === 'object') kRow.rowDesignGroups[j] = kRow.rowDesignGroups[j].id;
                        }
                    }

                    if (typeof kRow.width === 'string') {
                        kRow.width = false;
                    }

                    if (typeof kRow.defaultWidth === 'boolean') {
                        delete kRow.defaultWidth;
                    }

                    if (typeof kRow.image) {
                        if (!isDataURL(kRow.image)) {
                            externalImages.add(kRow.image);
                        } else if (!hasAvif.value) {
                            hasAvif.value = isAvif(kRow.image);
                        }
                    }

                    if (typeof kRow.requireds !== 'undefined') {
                        for (let j = 0; j < kRow.requireds.length; j++) {
                            const req: Requireds = kRow.requireds[j];
                            if (req.type === 'or' && req.orRequired && typeof req.orRequireds === 'undefined') {
                                req.orRequireds = [];
                                for (let k = 0; k < req.orRequired.length; k++) {
                                    req.orRequireds.push({
                                        required: true,
                                        requireds: [],
                                        orRequired: [],
                                        orRequireds: [],
                                        id: '',
                                        type: 'id',
                                        reqId: req.orRequired[k].req || '',
                                        reqId1: '',
                                        reqId2: '',
                                        reqId3: '',
                                        reqPoints: 0,
                                        showRequired: req.showRequired,
                                        operator: req.operator,
                                        afterText: req.afterText,
                                        beforeText: req.beforeText,
                                        orNum: req.orNum,
                                        selNum: req.selNum,
                                        selFromOperators: '1',
                                        more: []
                                    });
                                }
                            }
                            if (typeof req.requireds !== 'undefined') {
                                for (let l = 0; l < req.requireds.length; l++) {
                                    const rReq: Requireds = req.requireds[l];
                                    if (rReq.type === 'or' && rReq.orRequired && typeof rReq.orRequireds === 'undefined') {
                                        rReq.orRequireds = [];
                                        for (let m = 0; m < rReq.orRequired.length; m++) {
                                            rReq.orRequireds.push({
                                                required: true,
                                                requireds: [],
                                                orRequired: [],
                                                orRequireds: [],
                                                id: '',
                                                type: 'id',
                                                reqId: rReq.orRequired[m].req || '',
                                                reqId1: '',
                                                reqId2: '',
                                                reqId3: '',
                                                reqPoints: 0,
                                                showRequired: rReq.showRequired,
                                                operator: rReq.operator,
                                                afterText: rReq.afterText,
                                                beforeText: rReq.beforeText,
                                                orNum: rReq.orNum,
                                                selNum: rReq.selNum,
                                                selFromOperators: '1',
                                                more: []
                                            });
                                        }
                                    }
                                }
                            } else {
                                req.requireds = [];
                            }
                            migrateReq(req, tempApp.appVersion);
                        }
                    }
                    
                    if (typeof kRow.objects !== 'undefined') {
                        for (let j = 0; j < kRow.objects.length; j++) {
                            const kObj = kRow.objects[j];

                            kObj.index = j;
                            initPrivateStyling(kObj, false);
                            if (typeof kObj.styling !== 'undefined') {
                                initStyling(kObj.styling, typeof tempApp.version === 'undefined' || tempApp.version === '2.0.0-beta');
                            }

                            if (kObj.multiplyPointtypeIsOn) {
                                if (typeof kObj.pointTypeToMultiply === 'string') kObj.pointTypeToMultiply = [kObj.pointTypeToMultiply];
                                if (typeof kObj.startingSumAtMultiply === 'number') kObj.startingSumAtMultiply = [kObj.startingSumAtMultiply];
                            }

                            if (kObj.dividePointtypeIsOn) {
                                if (typeof kObj.pointTypeToDivide === 'string') kObj.pointTypeToDivide = [kObj.pointTypeToDivide];
                                if (typeof kObj.startingSumAtDivide === 'number') kObj.startingSumAtDivide = [kObj.startingSumAtDivide];
                            }

                            if (kObj.fadeTransitionIsOn && typeof kObj.fadeTransitionTime !== 'undefined') {
                                kObj.fadeInTransitionTime = kObj.fadeTransitionTime;
                                kObj.fadeOutTransitionTime = kObj.fadeTransitionTime;
                                delete kObj.fadeTransitionTime;
                            }

                            if (kObj.addToAllowChoice && typeof kObj.idOfAllowChoice === 'string') {
                                kObj.idOfAllowChoice = [kObj.idOfAllowChoice];
                            }
                            
                            if (typeof kObj.groups !== 'undefined') {
                                for (let k = 0; k < kObj.groups.length; k++) {
                                    if (typeof kObj.groups[k] === 'object') kObj.groups[k] = kObj.groups[k].id;
                                }
                            }

                            if (typeof kObj.objectDesignGroups !== 'undefined') {
                                for (let k = 0; k < kObj.objectDesignGroups.length; k++) {
                                    if (typeof kObj.objectDesignGroups[k] === 'object') kObj.objectDesignGroups[k] = kObj.objectDesignGroups[k].id;
                                }
                            }

                            if (typeof kObj.defaultAspectHeight !== 'undefined') {
                                delete kObj.defaultAspectHeight;
                            }

                            if (typeof kObj.defaultAspectWidth !== 'undefined') {
                                delete kObj.defaultAspectWidth;
                            }

                            if (kObj.isSelectableMultiple && typeof kObj.numMultipleTimesMinus !== 'undefined' && typeof kObj.initMultipleTimesMinus === 'undefined') {
                                kObj.initMultipleTimesMinus = kObj.forcedActivated ? 0 : kObj.numMultipleTimesMinus;
                            }

                            if (typeof kObj.width === 'string') {
                                delete kObj.width;
                            }

                            if (typeof kObj.defaultWidth === 'boolean') {
                                delete kObj.defaultWidth;
                            }

                            if (typeof kObj.sfxId !== 'undefined') {
                                if (kObj.sfxOnSelect && typeof kObj.sfxIdOnSelect === 'undefined') kObj.sfxIdOnSelect = kObj.sfxId;
                                if (kObj.sfxOnDeselect && typeof kObj.sfxIdOnDeselect === 'undefined') kObj.sfxIdOnDeselect = kObj.sfxId;
                                delete kObj.sfxId;
                            }

                            if (!kObj.addonJustify) {
                                kObj.addonJustify = typeof tempApp.defaultAddonJustify !== 'undefined' ? tempApp.defaultAddonJustify : defaultApp.defaultAddonJustify;
                            }

                            if (typeof kObj.image) {
                                if (!isDataURL(kObj.image)) {
                                    externalImages.add(kObj.image);
                                } else if (!hasAvif.value) {
                                    hasAvif.value = isAvif(kObj.image);
                                }
                            }

                            if (typeof kObj.scores !== 'undefined') {
                                for (let k = 0; k < kObj.scores.length; k++) {
                                    const kScore = kObj.scores[k];
                                    if (kScore.isNotRecalculatable && compareVersion(tempApp.appVersion, '2.10.0') === -1) {
                                        kScore.isNotRecalculateSelf = true;
                                    }
                                    if (typeof kScore.requireds !== 'undefined') {
                                        for (let l = 0; l < kScore.requireds.length; l++) {
                                            const req: Requireds = kScore.requireds[l];
                                            if (req.type === 'or' && req.orRequired && typeof req.orRequireds === 'undefined') {
                                                req.orRequireds = [];
                                                for (let m = 0; m < req.orRequired.length; m++) {
                                                    req.orRequireds.push({
                                                        required: true,
                                                        requireds: [],
                                                        orRequired: [],
                                                        orRequireds: [],
                                                        id: '',
                                                        type: 'id',
                                                        reqId: req.orRequired[m].req || '',
                                                        reqId1: '',
                                                        reqId2: '',
                                                        reqId3: '',
                                                        reqPoints: 0,
                                                        showRequired: req.showRequired,
                                                        operator: req.operator,
                                                        afterText: req.afterText,
                                                        beforeText: req.beforeText,
                                                        orNum: req.orNum,
                                                        selNum: req.selNum,
                                                        selFromOperators: '1',
                                                        more: []
                                                    });
                                                }
                                            }
                                            if (typeof req.requireds !== 'undefined') {
                                                for (let m = 0; m < req.requireds.length; m++) {
                                                    const rReq: Requireds = req.requireds[m];
                                                    if (rReq.type === 'or' && rReq.orRequired && typeof rReq.orRequireds === 'undefined') {
                                                        rReq.orRequireds = [];
                                                        for (let n = 0; n < rReq.orRequired.length; n++) {
                                                            rReq.orRequireds.push({
                                                                required: true,
                                                                requireds: [],
                                                                orRequired: [],
                                                                orRequireds: [],
                                                                id: '',
                                                                type: 'id',
                                                                reqId: rReq.orRequired[n].req || '',
                                                                reqId1: '',
                                                                reqId2: '',
                                                                reqId3: '',
                                                                reqPoints: 0,
                                                                showRequired: rReq.showRequired,
                                                                operator: rReq.operator,
                                                                afterText: rReq.afterText,
                                                                beforeText: rReq.beforeText,
                                                                orNum: rReq.orNum,
                                                                selNum: rReq.selNum,
                                                                selFromOperators: '1',
                                                                more: []
                                                            });
                                                        }
                                                    }
                                                }
                                            }
                                            migrateReq(req, tempApp.appVersion);
                                        }
                                    } else {
                                        kScore.requireds = [];
                                    }
                                }
                            }

                            if (typeof kObj.requireds !== 'undefined') {
                                for (let k = 0; k < kObj.requireds.length; k++) {
                                    const req: Requireds = kObj.requireds[k];
                                    if (req.type === 'or' && req.orRequired && typeof req.orRequireds === 'undefined') {
                                        req.orRequireds = [];
                                        for (let l = 0; l < req.orRequired.length; l++) {
                                            req.orRequireds.push({
                                                required: true,
                                                requireds: [],
                                                orRequired: [],
                                                orRequireds: [],
                                                id: '',
                                                type: 'id',
                                                reqId: req.orRequired[l].req || '',
                                                reqId1: '',
                                                reqId2: '',
                                                reqId3: '',
                                                reqPoints: 0,
                                                showRequired: req.showRequired,
                                                operator: req.operator,
                                                afterText: req.afterText,
                                                beforeText: req.beforeText,
                                                orNum: req.orNum,
                                                selNum: req.selNum,
                                                selFromOperators: '1',
                                                more: []
                                            });
                                        }
                                    }
                                    if (typeof req.requireds !== 'undefined') {
                                        for (let l = 0; l < req.requireds.length; l++) {
                                            const rReq: Requireds = req.requireds[l];
                                            if (rReq.type === 'or' && rReq.orRequired && typeof rReq.orRequireds === 'undefined') {
                                                rReq.orRequireds = [];
                                                for (let m = 0; m < rReq.orRequired.length; m++) {
                                                    rReq.orRequireds.push({
                                                        required: true,
                                                        requireds: [],
                                                        orRequired: [],
                                                        orRequireds: [],
                                                        id: '',
                                                        type: 'id',
                                                        reqId: rReq.orRequired[m].req || '',
                                                        reqId1: '',
                                                        reqId2: '',
                                                        reqId3: '',
                                                        reqPoints: 0,
                                                        showRequired: rReq.showRequired,
                                                        operator: rReq.operator,
                                                        afterText: rReq.afterText,
                                                        beforeText: rReq.beforeText,
                                                        orNum: rReq.orNum,
                                                        selNum: rReq.selNum,
                                                        selFromOperators: '1',
                                                        more: []
                                                    });
                                                }
                                            }
                                        }
                                    }
                                    migrateReq(req, tempApp.appVersion);
                                }
                            } else {
                                kObj.requireds = [];
                            }

                            for (let k = 0; k < kObj.addons.length; k++) {
                                const kAddon = kObj.addons[k];

                                if (typeof kAddon.template === 'undefined' || kAddon.template === 0) kAddon.template = 1;
                                kAddon.parentId = kObj.id;

                                if (typeof kAddon.sfxId !== 'undefined') {
                                    if (kAddon.sfxOnSelect && typeof kAddon.sfxIdOnSelect === 'undefined') kAddon.sfxIdOnSelect = kAddon.sfxId;
                                    if (kAddon.sfxOnDeselect && typeof kAddon.sfxIdOnDeselect === 'undefined') kAddon.sfxIdOnDeselect = kAddon.sfxId;
                                    delete kAddon.sfxId;
                                }

                                if (typeof kAddon.image) {
                                    if (!isDataURL(kAddon.image)) {
                                        externalImages.add(kAddon.image);
                                    } else if (!hasAvif.value) {
                                        hasAvif.value = isAvif(kAddon.image);
                                    }
                                }

                                if (typeof kAddon.requireds !== 'undefined') {
                                    for (let l = 0; l < kAddon.requireds.length; l++) {
                                        const req: Requireds = kAddon.requireds[l];
                                        if (req.type === 'or' && req.orRequired && typeof req.orRequireds === 'undefined') {
                                            req.orRequireds = [];
                                            for (let m = 0; m < req.orRequired.length; m++) {
                                                req.orRequireds.push({
                                                    required: true,
                                                    requireds: [],
                                                    orRequired: [],
                                                    orRequireds: [],
                                                    id: '',
                                                    type: 'id',
                                                    reqId: req.orRequired[m].req || '',
                                                    reqId1: '',
                                                    reqId2: '',
                                                    reqId3: '',
                                                    reqPoints: 0,
                                                    showRequired: req.showRequired,
                                                    operator: req.operator,
                                                    afterText: req.afterText,
                                                    beforeText: req.beforeText,
                                                    orNum: req.orNum,
                                                    selNum: req.selNum,
                                                    selFromOperators: '1',
                                                    more: []
                                                });
                                            }
                                        }
                                        if (typeof req.requireds !== 'undefined') {
                                            for (let m = 0; m < req.requireds.length; m++) {
                                                const rReq: Requireds = req.requireds[m];
                                                if (rReq.type === 'or' && rReq.orRequired && typeof rReq.orRequireds === 'undefined') {
                                                    rReq.orRequireds = [];
                                                    for (let n = 0; n < rReq.orRequired.length; n++) {
                                                        rReq.orRequireds.push({
                                                            required: true,
                                                            requireds: [],
                                                            orRequired: [],
                                                            orRequireds: [],
                                                            id: '',
                                                            type: 'id',
                                                            reqId: rReq.orRequired[n].req || '',
                                                            reqId1: '',
                                                            reqId2: '',
                                                            reqId3: '',
                                                            reqPoints: 0,
                                                            showRequired: rReq.showRequired,
                                                            operator: rReq.operator,
                                                            afterText: rReq.afterText,
                                                            beforeText: rReq.beforeText,
                                                            orNum: rReq.orNum,
                                                            selNum: rReq.selNum,
                                                            selFromOperators: '1',
                                                            more: []
                                                        });
                                                    }
                                                }
                                            }
                                        }
                                        migrateReq(req, tempApp.appVersion);
                                    }
                                } else {
                                    kAddon.requireds = [];
                                }

                                if (typeof kAddon.scores !== 'undefined') {
                                    for (let l = 0; l < kAddon.scores.length; l++) {
                                        const kScore = kAddon.scores[l];
                                        if (kScore.isNotRecalculatable && compareVersion(tempApp.appVersion, '2.10.0') === -1) {
                                            kScore.isNotRecalculateSelf = true;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            } else if (key === 'objectDesignGroups' || key === 'rowDesignGroups') {
                for (let i = 0; i < tempApp[key].length; i++) {
                    const dGroup = tempApp[key][i];

                    if (typeof dGroup.activatedId === 'undefined') dGroup.activatedId = '';
                    if (typeof dGroup.elements === 'undefined') dGroup.elements = [];
                    if (typeof dGroup.backpackElements === 'undefined') dGroup.backpackElements = [];
                    if (typeof dGroup.groupElements === 'undefined') dGroup.groupElements = [];

                    for (let j = 0; j < dGroup.elements.length; j++) {
                        if (typeof dGroup.elements[j] === 'object') dGroup.elements[j] = dGroup.elements[j].id;
                    }

                    for (let j = 0; j < dGroup.backpackElements.length; j++) {
                        if (typeof dGroup.backpackElements[j] === 'object') dGroup.backpackElements[j] = dGroup.backpackElements[j].id;
                    }

                    initFilterStyling(dGroup);
                    initStyling(dGroup.styling, typeof tempApp.version === 'undefined' || tempApp.version === '2.0.0-beta');
                }
            } else if (key === 'pointTypes') {
                for (let i = 0; i < tempApp[key].length; i++) {
                    const kPoint = tempApp[key][i];

                    if (typeof kPoint.initValue === 'undefined') kPoint.initValue = kPoint.startingSum;
                    if (typeof kPoint.positiveColor === 'object' && typeof kPoint.positiveColor.hexa !== 'undefined') kPoint.positiveColor = kPoint.positiveColor.hexa;
                    if (typeof kPoint.negativeColor === 'object' && typeof kPoint.negativeColor.hexa !== 'undefined') kPoint.negativeColor = kPoint.negativeColor.hexa;
                    if (typeof kPoint.privateColor === 'object' && typeof kPoint.privateColor.hexa !== 'undefined') kPoint.privateColor = kPoint.privateColor.hexa;
                    if (typeof kPoint.privateNegativeColor === 'object' && typeof kPoint.privateNegativeColor.hexa !== 'undefined') kPoint.privateNegativeColor = kPoint.privateNegativeColor.hexa;
                }
            } else if (key === 'groups') {
                for (let i = 0; i < tempApp[key].length; i++) {
                    const group = tempApp[key][i];

                    if (typeof group.elements === 'undefined') group.elements = [];
                    if (typeof group.rowElements === 'undefined') group.rowElements = [];

                    for (let j = 0; j < group.elements.length; j++) {
                        if (typeof group.elements[j] === 'object') {
                            group.elements[j] = group.elements[j].id;
                        }
                    }

                    for (let j = 0; j < group.rowElements.length; j++) {
                        if (typeof group.rowElements[j] === 'object') {
                            group.rowElements[j] = group.rowElements[j].id;
                        }
                    }
                }
            } else if (key === 'globalRequirements') {
                for (let i = 0; i < tempApp[key].length; i++) {
                    const gReq = tempApp[key][i];

                    if (typeof gReq.requireds !== 'undefined') {
                        for (let j = 0; j < gReq.requireds.length; j++) {
                            const req: Requireds = gReq.requireds[j];
                            if (req.type === 'or' && req.orRequired && typeof req.orRequireds === 'undefined') {
                                req.orRequireds = [];
                                for (let k = 0; k < req.orRequired.length; k++) {
                                    req.orRequireds.push({
                                        required: true,
                                        requireds: [],
                                        orRequired: [],
                                        orRequireds: [],
                                        id: '',
                                        type: 'id',
                                        reqId: req.orRequired[k].req || '',
                                        reqId1: '',
                                        reqId2: '',
                                        reqId3: '',
                                        reqPoints: 0,
                                        showRequired: req.showRequired,
                                        operator: req.operator,
                                        afterText: req.afterText,
                                        beforeText: req.beforeText,
                                        orNum: req.orNum,
                                        selNum: req.selNum,
                                        selFromOperators: '1',
                                        more: []
                                    });
                                }
                            }
                            if (typeof req.requireds !== 'undefined') {
                                for (let l = 0; l < req.requireds.length; l++) {
                                    const rReq: Requireds = req.requireds[l];
                                    if (rReq.type === 'or' && rReq.orRequired && typeof rReq.orRequireds === 'undefined') {
                                        rReq.orRequireds = [];
                                        for (let m = 0; m < rReq.orRequired.length; m++) {
                                            rReq.orRequireds.push({
                                                required: true,
                                                requireds: [],
                                                orRequired: [],
                                                orRequireds: [],
                                                id: '',
                                                type: 'id',
                                                reqId: rReq.orRequired[m].req || '',
                                                reqId1: '',
                                                reqId2: '',
                                                reqId3: '',
                                                reqPoints: 0,
                                                showRequired: rReq.showRequired,
                                                operator: rReq.operator,
                                                afterText: rReq.afterText,
                                                beforeText: rReq.beforeText,
                                                orNum: rReq.orNum,
                                                selNum: rReq.selNum,
                                                selFromOperators: '1',
                                                more: []
                                            });
                                        }
                                    }
                                }
                            }
                            migrateReq(req, tempApp.appVersion);
                        }
                    } else {
                        gReq.requireds = [];
                    }
                }
            } else if (key === 'words') {
                for (let i = 0; i < tempApp[key].length; i++) {
                    const word = tempApp[key][i];

                    if (typeof word.replaceText === 'undefined') word.replaceText = '';
                }
            }
        } else if (typeof tempApp[key] === 'object') {
            if (key === 'styling') {
                initStyling(tempApp[key], typeof tempApp.version === 'undefined' || tempApp.version === '2.0.0-beta', true);
            }
        }
    }

    activatedMap.clear();
    pointTypeMap.clear();
    rowMap.clear();
    choiceMap.clear();
    groupMap.clear();
    globalReqMap.clear();
    wordMap.clear();
    variableMap.clear();
    rowDesignMap.clear();
    objectDesignMap.clear();
    mdObjects.splice(0);
    scoreSet.clear();
    // Editor: clear the previous project's sfx, music state and font links.
    if (appHooks.profile === 'editor') {
        appHooks.onProjectReset?.();
        sfxMap.clear();

        if (bgmVariables.bgmTitleInterval !== 0) {
            window.clearInterval(bgmVariables.bgmTitleInterval);
            bgmVariables.bgmTitleInterval = 0;
        }
        if (bgmVariables.bgmPlayInterval !== 0) {
            window.clearInterval(bgmVariables.bgmPlayInterval);
            bgmVariables.bgmPlayInterval = 0;
        }
        if (bgmVariables.bgmFadeInterval !== 0) {
            window.clearInterval(bgmVariables.bgmFadeInterval);
            bgmVariables.bgmFadeInterval = 0;
        }
        if (bgmVariables.bgmFadeTimer !== 0) {
            window.clearTimeout(bgmVariables.bgmFadeTimer);
            bgmVariables.bgmFadeTimer = 0;
        }

        bgmVariables.isBgmInit = 0;
        bgmVariables.bgmIsPlaying = false;
        bgmVariables.bgmTitle = 'No Audio Title';
        bgmVariables.curBgmTime = 0;
        bgmVariables.curBgmLength = 0;
        bgmVariables.isSeeking = false;
        bgmVariables.lastFadeTime = 0;
        bgmVariables.isFadingOut = false;
        bgmVariables.bgmObjectId = '';

        bgmPlayer.update(p => {
            p?.destroy();
            return null;
        });

        if (typeof app.googleFonts !== 'undefined') {
            for (let i = 0; i < app.googleFonts.length; i++) {
                const fontId = app.googleFonts[i].replace(/ /g, '+');
                const link = document.getElementById(fontId);
        
                if (link) {
                    link.remove();
                }
            }
        }

        if (typeof app.customFonts !== 'undefined') {
            for (let i = 0; i < app.customFonts.length; i++) {
                const url = app.customFonts[i];
                const link = document.getElementById(url);

                if (link) {
                    link.remove();
                }
            }
        }
    }

    const defaultKeys = Object.keys(defaultApp);
    for (let i = 0; i < defaultKeys.length; i++) {
        const key = defaultKeys[i];
        
        if (defaultApp.hasOwnProperty(key)) {
            app[key] = defaultApp[key];
        } else {
            delete app[key];
        }
    }
    
    const tempKeys = Object.keys(tempApp);
    for (let i = 0; i < tempKeys.length; i++) {
        const key = tempKeys[i];

        app[key] = tempApp[key];
    }

    appHooks.onFontsReset?.();

    // Viewer: the reader's own settings (localStorage) override the project's.
    if (appHooks.profile === 'viewer') {
        const s = localStorage.getItem('settings');
        if (s) {
            const settings: {
                objectsPerRow: string,
                smallerScreenPx: number,
                minimizeTemplate: boolean,
                enableHalfRow: boolean,
                buildAutoSaveIsOn: boolean,
                buildAutoSaveInterval: boolean,
                preloadImages: boolean,
                allowDeselect: boolean,
                isSingleFile: boolean,
                showMusicPlayer: boolean,
                cropperPosition: boolean,
                backPackWidth: number
            } = JSON.parse(s);

            for (const [key, val] of Object.entries(settings)) {
                if (key in app) {
                    app[key] = val;
                }
            }
        }
    }

    for (let i = 0; i < app.googleFonts.length; i++) {
        const fontId = app.googleFonts[i].replace(/ /g, '+');
    
        if (!document.getElementById(fontId)) {
            const url = `https://fonts.googleapis.com/css2?family=${fontId}&display=swap`;
            const link = document.createElement('link');

            link.id = fontId;
            link.rel = 'stylesheet';
            link.href = url;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
        }

        appHooks.onGoogleFont?.(app.googleFonts[i]);
    }

    for (let i = 0; i < app.customFonts.length; i++) {
        const url = app.customFonts[i];

        if (!document.getElementById(url)) {
            const link = document.createElement('link');
        
            link.id = url;
            link.rel = 'stylesheet';
            link.href = url;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
        }
    }

    for (let i = 0; i < app.pointTypes.length; i++) {
        const iPoint = app.pointTypes[i];

        if (typeof iPoint.id === 'undefined' || iPoint.id === '') iPoint.id = generateId(0, 4, 'point');
        iPoint.id = checkDupId(iPoint.id, pointTypeMap);
        if (typeof iPoint.initValue === 'undefined') iPoint.initValue = iPoint.startingSum;
        if (typeof tempApp.version === 'undefined') {
            if (typeof iPoint.isNotShownObjects === 'undefined' && iPoint.activatedId !== '') iPoint.isNotShownObjects = true;
            if (typeof iPoint.isNotShownPointBar === 'undefined' && iPoint.activatedId !== '') iPoint.isNotShownPointBar = true;
        }
        pointTypeMap.set(iPoint.id, iPoint);
    }

    for (let i = 0; i < app.rows.length; i++) {
        const iRow = app.rows[i];

        if (typeof iRow.id === 'undefined' || iRow.id === '') iRow.id = generateId(0, app.rowIdLength, 'row');
        iRow.id = checkDupId(iRow.id, rowMap);
        rowMap.set(iRow.id, iRow);
        for (let j = 0; j < iRow.objects.length; j++) {
            const iChoice = iRow.objects[j];

            if (typeof iChoice.id === 'undefined' || iChoice.id === '') iChoice.id = generateId(0, app.objectIdLength, 'choice');
            iChoice.id = checkDupId(iChoice.id, choiceMap);
            choiceMap.set(iChoice.id, {choice: iChoice, row: iRow});

            for (let k = 0; k < iChoice.scores.length; k++) {
                const iScore = iChoice.scores[k];

                if (typeof iScore.idx === 'undefined' || iScore.idx === '') iScore.idx = generateId(0, 5, 's');
                iScore.idx = checkDupId(iScore.idx, scoreSet);
                scoreSet.add(iScore.idx);
            }

            if (iChoice.addons && iChoice.addons.length > 0) {
                for (let k = 0; k < iChoice.addons.length; k++) {
                    const iAddon = iChoice.addons[k];

                    if (iAddon.isSelectable) {
                        iAddon.id = checkDupId(iAddon.id, choiceMap);
                        choiceMap.set(iAddon.id, {choice: iAddon, row: iRow});

                        if (iAddon.scores && iAddon.scores.length > 0) {
                            for(let l = 0; l < iAddon.scores.length; l++) {
                                const iScore = iAddon.scores[l];

                                if (typeof iScore.idx === 'undefined' || iScore.idx === '') iScore.idx = generateId(0, 5, 's');
                                iScore.idx = checkDupId(iScore.idx, scoreSet);
                                scoreSet.add(iScore.idx);
                            }
                        }
                    }
                }
            }
        }
    }

    for (let i = 0; i < app.backpack.length; i++) {
        const iRow = app.backpack[i];

        if (typeof iRow.id === 'undefined' || iRow.id === '') iRow.id = generateId(0, app.rowIdLength, 'row');
        iRow.id = checkDupId(iRow.id, rowMap);
        rowMap.set(iRow.id, iRow);
        for (let j = 0; j < iRow.objects.length; j++) {
            const iChoice = iRow.objects[j];

            if (typeof iChoice.id === 'undefined' || iChoice.id === '') iChoice.id = generateId(0, app.objectIdLength, 'choice');
            iChoice.id = checkDupId(iChoice.id, choiceMap);
            choiceMap.set(iChoice.id, {choice: iChoice, row: iRow});

            for (let k = 0; k < iChoice.scores.length; k++) {
                const iScore = iChoice.scores[k];

                if (typeof iScore.idx === 'undefined' || iScore.idx === '') iScore.idx = generateId(0, 5, 's');
                iScore.idx = checkDupId(iScore.idx, scoreSet);
                scoreSet.add(iScore.idx);
            }

            if (iChoice.addons && iChoice.addons.length > 0) {
                for (let k = 0; k < iChoice.addons.length; k++) {
                    const iAddon = iChoice.addons[k];

                    if (iAddon.isSelectable) {
                        iAddon.id = checkDupId(iAddon.id, choiceMap);
                        choiceMap.set(iAddon.id, {choice: iAddon, row: iRow});

                        if (iAddon.scores && iAddon.scores.length > 0) {
                            for(let l = 0; l < iAddon.scores.length; l++) {
                                const iScore = iAddon.scores[l];

                                if (typeof iScore.idx === 'undefined' || iScore.idx === '') iScore.idx = generateId(0, 5, 's');
                                iScore.idx = checkDupId(iScore.idx, scoreSet);
                                scoreSet.add(iScore.idx);
                            }
                        }
                    }
                }
            }
        }
    }

    for (let i = 0; i < app.groups.length; i++) {
        const iGroup = app.groups[i];

        if (typeof iGroup.id === 'undefined' || iGroup.id === '') iGroup.id = generateId(0, 4, 'group');
        iGroup.id = checkDupId(iGroup.id, groupMap);
        groupMap.set(iGroup.id, app.groups[i]);

        for (let j = iGroup.elements.length - 1; j >= 0; j--) {
            if (!choiceMap.has(iGroup.elements[j])) {
                iGroup.elements.splice(j, 1);
            }
        }

        for (let j = iGroup.rowElements.length - 1; j >= 0; j--) {
            if (!rowMap.has(iGroup.rowElements[j])) {
                iGroup.rowElements.splice(j, 1);
            }
        }
    }

    for (let i = 0; i < app.rows.length; i++) {
        const iRow = app.rows[i];

        if (typeof iRow.groups !== 'undefined') {
            for (let j = iRow.groups.length - 1; j >= 0; j--) {
                if (!groupMap.has(iRow.groups[j])) {
                    iRow.groups.splice(j, 1);
                }
            }
        }

        for (let j = 0; j < iRow.objects.length; j++) {
            const iChoice = iRow.objects[j];

            if (typeof iChoice.groups !== 'undefined') {
                for (let k = iChoice.groups.length - 1; k >= 0; k--) {
                    if (!groupMap.has(iChoice.groups[k])) {
                        iChoice.groups.splice(k, 1);
                    }
                }
            }
        }
    }

    for (let i = 0; i < app.backpack.length; i++) {
        const iRow = app.backpack[i];

        if (typeof iRow.groups !== 'undefined') {
            for (let j = iRow.groups.length - 1; j >= 0; j--) {
                if (!groupMap.has(iRow.groups[j])) {
                    iRow.groups.splice(j, 1);
                }
            }
        }

        for (let j = 0; j < iRow.objects.length; j++) {
            const iChoice = iRow.objects[j];

            if (typeof iChoice.groups !== 'undefined') {
                for (let k = iChoice.groups.length - 1; k >= 0; k--) {
                    if (!groupMap.has(iChoice.groups[k])) {
                        iChoice.groups.splice(k, 1);
                    }
                }
            }
        }
    }

    for (let i = 0; i < app.words.length; i++) {
        const iWord = app.words[i];

        if (typeof iWord.id === 'undefined' || iWord.id === '') iWord.id = generateId(0, 4, 'word');
        iWord.id = checkDupId(iWord.id, wordMap);
        wordMap.set(iWord.id, app.words[i]);
    }

    for (let i = 0; i < app.variables.length; i++) {
        const iVariable = app.variables[i];

        if (typeof iVariable.id === 'undefined' || iVariable.id === '') iVariable.id = generateId(0, 4, 'variable');
        iVariable.id = checkDupId(iVariable.id, variableMap);
        variableMap.set(iVariable.id, app.variables[i]);
    }

    if (typeof app.rowDesignGroups !== 'undefined') {
        for (let i = 0; i < app.rowDesignGroups.length; i++) {
            const designGroup = app.rowDesignGroups[i];

            if (typeof designGroup.id === 'undefined' || designGroup.id === '') designGroup.id = generateId(0, 4, 'design');
            designGroup.id = checkDupId(designGroup.id, rowDesignMap);

            for (let j = designGroup.elements.length - 1; j >= 0; j--) {
                if (!rowMap.has(designGroup.elements[j])) {
                    designGroup.elements.splice(j, 1);
                }
            }

            for (let j = designGroup.backpackElements.length - 1; j >= 0; j--) {
                if (!rowMap.has(designGroup.backpackElements[j])) {
                    designGroup.backpackElements.splice(j, 1);
                }
            }

            if (typeof designGroup.groupElements !== 'undefined') {
                for (let j = designGroup.groupElements.length - 1; j >= 0; j--) {
                    if (!groupMap.has(designGroup.groupElements[j])) {
                        designGroup.groupElements.splice(j, 1);
                    }
                }
            }

            rowDesignMap.set(designGroup.id, designGroup);
        }
    }

    if (typeof app.objectDesignGroups !== 'undefined') {
        for (let i = 0; i < app.objectDesignGroups.length; i++) {
            const designGroup = app.objectDesignGroups[i];

            if (typeof designGroup.id === 'undefined' || designGroup.id === '') designGroup.id = generateId(0, 4, 'design');
            designGroup.id = checkDupId(designGroup.id, objectDesignMap);

            for (let j = designGroup.elements.length - 1; j >= 0; j--) {
                if (!choiceMap.has(designGroup.elements[j])) {
                    designGroup.elements.splice(j, 1);
                }
            }

            for (let j = designGroup.backpackElements.length - 1; j >= 0; j--) {
                if (!choiceMap.has(designGroup.backpackElements[j])) {
                    designGroup.backpackElements.splice(j, 1);
                }
            }

            if (typeof designGroup.groupElements !== 'undefined') {
                for (let j = designGroup.groupElements.length - 1; j >= 0; j--) {
                    if (!groupMap.has(designGroup.groupElements[j])) {
                        designGroup.groupElements.splice(j, 1);
                    }
                }
            }

            objectDesignMap.set(app.objectDesignGroups[i].id, app.objectDesignGroups[i]);
        }
    }

    for (let i = 0; i < app.groups.length; i++) {
        const iGroup = app.groups[i];

        if (typeof iGroup.designGroups !== 'undefined') {
            for (let j = iGroup.designGroups.length - 1; j >= 0; j--) {
                if (!rowDesignMap.has(iGroup.designGroups[j]) && !objectDesignMap.has(iGroup.designGroups[j])) {
                    iGroup.designGroups.splice(j, 1);
                }
            }
        }
    }

    if (typeof app.globalRequirements !== 'undefined') {
        for (let i = 0; i < app.globalRequirements.length; i++) {
            const globalReq = app.globalRequirements[i];

            globalReqMap.set(globalReq.id, globalReq);
        }
    }

    if (typeof app.categories !== 'undefined') {
        appHooks.onCategories?.(app.categories);
    }

    if (typeof app.customCSS !== 'undefined') {
        applyCustomCSS(app.customCSS);
    }

    if (app.autoSaveIsOn) {
        appHooks.restartAutoSave?.();
    }

    if (app.buildAutoSaveIsOn) {
        if (buildAbortController) {
            buildAbortController.abort();
        }
        buildAutoSave();
    }

    if (typeof app.isMute !== 'boolean') {
        app.curVolume = 100;
        app.isMute = false;
    }

    if (typeof app.soundEffects !== 'undefined') {
        for (let i = 0; i < app.soundEffects.length; i++) {
            const sfx = app.soundEffects[i];

            await loadSfx(sfx.id, sfx.audio);
            sfxMap.set(sfx.id, sfx);
        }
    }

    if (appHooks.shortcut) {
        window.removeEventListener('keydown', appHooks.shortcut);
        if (app.enableShortcut) {
            window.addEventListener('keydown', appHooks.shortcut);
        }
    }

    if (app.activated.length > 0) {
        await loadActivated(app.activated.join(','));
    }
}
