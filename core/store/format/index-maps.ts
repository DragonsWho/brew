// Load step: ids and lookup maps of the project in app (moved from initializeApp, format/load.ts).

import { pointTypeMap, rowMap, choiceMap, groupMap, globalReqMap, wordMap, variableMap, rowDesignMap, objectDesignMap, scoreSet, app } from '../state/app.svelte';
import { generateId, checkDupId } from '../text/labels';

// Written by no engine before ICC Plus 1.x began to read "not shown" together with the id: shown when the id is taken.
// Before, points with an id waited for it whatever the switch said, and "not shown" meant never.
const LATER = ['defaultSelReq', 'googleFonts', 'objectsPerRow', 'curVolume', 'isFadingOut'];

// Point types: ids (generated / de-duplicated), old defaults, pointTypeMap.
function indexPointTypes(tempApp: any) {
    const isEarly = !LATER.some((key) => key in tempApp);
    for (let i = 0; i < app.pointTypes.length; i++) {
        const iPoint = app.pointTypes[i];

        if (typeof iPoint.id === 'undefined' || iPoint.id === '') iPoint.id = generateId(0, 4, 'point');
        iPoint.id = checkDupId(iPoint.id, pointTypeMap);
        if (typeof iPoint.initValue === 'undefined') iPoint.initValue = iPoint.startingSum;
        if (typeof tempApp.version === 'undefined') {
            if (typeof iPoint.isNotShownObjects === 'undefined' && iPoint.activatedId !== '') iPoint.isNotShownObjects = true;
            if (typeof iPoint.isNotShownPointBar === 'undefined' && iPoint.activatedId !== '') iPoint.isNotShownPointBar = true;
            if (iPoint.isNotShownPointBar === false && iPoint.activatedId && isEarly) iPoint.isNotShownPointBar = true;
        }
        pointTypeMap.set(iPoint.id, iPoint);
    }
}

// Rows of one list (app.rows or app.backpack): ids, rowMap, choiceMap, scores and addons.
function indexRowList(rows: any[]) {
    for (let i = 0; i < rows.length; i++) {
        const iRow = rows[i];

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
}

// Groups: ids, groupMap; drop elements whose choice / row no longer exists.
function indexGroups() {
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
}

// Rows and choices of one list: drop group ids that no longer exist.
function dropMissingGroupRefs(rows: any[]) {
    for (let i = 0; i < rows.length; i++) {
        const iRow = rows[i];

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
}

// Words: ids, wordMap.
function indexWords() {
    for (let i = 0; i < app.words.length; i++) {
        const iWord = app.words[i];

        if (typeof iWord.id === 'undefined' || iWord.id === '') iWord.id = generateId(0, 4, 'word');
        iWord.id = checkDupId(iWord.id, wordMap);
        wordMap.set(iWord.id, app.words[i]);
    }
}

// Variables: ids, variableMap.
function indexVariables() {
    for (let i = 0; i < app.variables.length; i++) {
        const iVariable = app.variables[i];

        if (typeof iVariable.id === 'undefined' || iVariable.id === '') iVariable.id = generateId(0, 4, 'variable');
        iVariable.id = checkDupId(iVariable.id, variableMap);
        variableMap.set(iVariable.id, app.variables[i]);
    }
}

// Row design groups: ids, drop missing elements, rowDesignMap.
function indexRowDesignGroups() {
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
}

// Choice design groups: ids, drop missing elements, objectDesignMap.
function indexObjectDesignGroups() {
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
}

// Groups: drop design group ids that no longer exist.
function dropMissingDesignGroupRefs() {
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
}

// Global requirements: globalReqMap.
function indexGlobalRequirements() {
    if (typeof app.globalRequirements !== 'undefined') {
        for (let i = 0; i < app.globalRequirements.length; i++) {
            const globalReq = app.globalRequirements[i];

            globalReqMap.set(globalReq.id, globalReq);
        }
    }
}

// Step: index the project now in app: ids, lookup maps, dangling references dropped.
export function buildMaps(tempApp: any) {
    indexPointTypes(tempApp);
    indexRowList(app.rows);
    indexRowList(app.backpack);
    indexGroups();
    dropMissingGroupRefs(app.rows);
    dropMissingGroupRefs(app.backpack);
    indexWords();
    indexVariables();
    indexRowDesignGroups();
    indexObjectDesignGroups();
    dropMissingDesignGroupRefs();
    indexGlobalRequirements();
}
