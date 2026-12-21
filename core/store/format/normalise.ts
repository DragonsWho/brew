// Load step 1: the parsed project.json is normalised in place (moved from initializeApp, format/load.ts).

import { type Requireds } from '../types';
import { externalImages, hasAvif, defaultApp } from '../state/app.svelte';
import { initPrivateStyling, initStyling, initFilterStyling } from '../styling/styling';
import { keysToRemove, isDataURL, isAvif } from './schema';
import { compareVersion, migrateReq } from './migrate';

// One requirement list of a loaded project: old 'or' requirements (ids in orRequired, also one level down)
// get full orRequireds; then migrateReq (callers pass tempApp.appVersion: known-issues #5). emptyNested: a missing
// req.requireds becomes [] (row lists only).
function normaliseReqList(reqs: Requireds[], fileAppVersion: string | null, emptyNested = false) {
    for (let i = 0; i < reqs.length; i++) {
        const req: Requireds = reqs[i];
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
        } else if (emptyNested) {
            req.requireds = [];
        }
        migrateReq(req, fileAppVersion);
    }
}

// One choice of a row being loaded (index, styling, old field shapes, scores, requirements, addons).
function normaliseChoice(tempApp: any, kRow: any, j: number) {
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
                normaliseReqList(kScore.requireds, tempApp.appVersion);
            } else {
                kScore.requireds = [];
            }
        }
    }

    if (typeof kObj.requireds !== 'undefined') {
        normaliseReqList(kObj.requireds, tempApp.appVersion);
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
            normaliseReqList(kAddon.requireds, tempApp.appVersion);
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

// Rows and backpack rows: index, styling, old field shapes, requirements, then each choice.
function normaliseRows(tempApp: any, key: string) {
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
            normaliseReqList(kRow.requireds, tempApp.appVersion, true);
        }

        if (typeof kRow.objects !== 'undefined') {
            for (let j = 0; j < kRow.objects.length; j++) {
                normaliseChoice(tempApp, kRow, j);
            }
        }
    }
}

// Design groups: default lists, ids instead of objects, styling.
function normaliseDesignGroups(tempApp: any, key: string) {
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
}

// Point types: initValue, colour objects -> hex strings.
function normalisePointTypes(tempApp: any, key: string) {
    for (let i = 0; i < tempApp[key].length; i++) {
        const kPoint = tempApp[key][i];

        if (typeof kPoint.initValue === 'undefined') kPoint.initValue = kPoint.startingSum;
        if (typeof kPoint.positiveColor === 'object' && typeof kPoint.positiveColor.hexa !== 'undefined') kPoint.positiveColor = kPoint.positiveColor.hexa;
        if (typeof kPoint.negativeColor === 'object' && typeof kPoint.negativeColor.hexa !== 'undefined') kPoint.negativeColor = kPoint.negativeColor.hexa;
        if (typeof kPoint.privateColor === 'object' && typeof kPoint.privateColor.hexa !== 'undefined') kPoint.privateColor = kPoint.privateColor.hexa;
        if (typeof kPoint.privateNegativeColor === 'object' && typeof kPoint.privateNegativeColor.hexa !== 'undefined') kPoint.privateNegativeColor = kPoint.privateNegativeColor.hexa;
    }
}

// Groups: default lists, ids instead of objects.
function normaliseGroups(tempApp: any, key: string) {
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
}

// Global requirements: requirement lists.
function normaliseGlobalRequirements(tempApp: any, key: string) {
    for (let i = 0; i < tempApp[key].length; i++) {
        const gReq = tempApp[key][i];

        if (typeof gReq.requireds !== 'undefined') {
            normaliseReqList(gReq.requireds, tempApp.appVersion);
        } else {
            gReq.requireds = [];
        }
    }
}

// Words: default replaceText.
function normaliseWords(tempApp: any, key: string) {
    for (let i = 0; i < tempApp[key].length; i++) {
        const word = tempApp[key][i];

        if (typeof word.replaceText === 'undefined') word.replaceText = '';
    }
}

// Step 1: normalise the parsed project.json in place (drop removed keys, old shapes -> current).
// Does not touch app or the maps.
export function normaliseProject(tempApp: any) {
    const keys = Object.keys(tempApp);

    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];

        if (keysToRemove.indexOf(key) !== -1) {
            delete tempApp[key];
        } else if (Array.isArray(tempApp[key])) {
            if (key === 'rows' || key === 'backpack') {
                normaliseRows(tempApp, key);
            } else if (key === 'objectDesignGroups' || key === 'rowDesignGroups') {
                normaliseDesignGroups(tempApp, key);
            } else if (key === 'pointTypes') {
                normalisePointTypes(tempApp, key);
            } else if (key === 'groups') {
                normaliseGroups(tempApp, key);
            } else if (key === 'globalRequirements') {
                normaliseGlobalRequirements(tempApp, key);
            } else if (key === 'words') {
                normaliseWords(tempApp, key);
            }
        } else if (typeof tempApp[key] === 'object') {
            if (key === 'styling') {
                initStyling(tempApp[key], typeof tempApp.version === 'undefined' || tempApp.version === '2.0.0-beta', true);
            }
        }
    }
}
