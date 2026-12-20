import { type Choice, type SelectableAddon, type Row } from '../types';
import { rowMap, app, scoreSet, choiceMap, groupMap, objectDesignMap } from '../state/app.svelte';
import { generateId } from '../text/labels';
import { deleteDiscount } from '../engine/discount';

export function duplicateRow(localChoice: Choice | SelectableAddon, localRow: Row) {
    if (typeof localChoice.duplicateRowId !== 'undefined' && typeof localChoice.duplicateRowPlace !== 'undefined') {
        const dRowId = localChoice.duplicateRowId;
        let num = 0;

        for (const id of rowMap.keys()) {
            if (id.split('/D#')[0] === dRowId.split('/D#')[0]) {
                num++;
            }
        }

        const sRow = rowMap.get(localChoice.duplicateRowId);
        const tRow = rowMap.get(localChoice.duplicateRowPlace);
        const suffix = `/D#${num}`;

        if (typeof sRow !== 'undefined' && typeof tRow !== 'undefined') {
            const newRow: Row = JSON.parse(JSON.stringify(sRow));

            newRow.id = `${newRow.id.split('/D#')[0]}${suffix}`;

            if (tRow.isBackpack) {
                app.backpack.splice(tRow.index + 1, 0, newRow);
                rowMap.set(newRow.id, app.backpack[tRow.index + 1]);

                for (let i = tRow.index + 1; i < app.backpack.length; i++) {
                    app.backpack[i].index = i;
                }
            } else {
                app.rows.splice(tRow.index + 1, 0, newRow);
                rowMap.set(newRow.id, app.rows[tRow.index + 1]);

                for (let i = tRow.index + 1; i < app.rows.length; i++) {
                    app.rows[i].index = i;
                }
            }

            for (let i = 0; i < newRow.objects.length; i++) {
                const newChoice = newRow.objects[i];

                newChoice.id = `${newChoice.id.split('/D#')[0]}${suffix}`;
                newChoice.isActive = false;
                delete newChoice.forcedActivated;
                delete newChoice.appliedDisChoices;

                for (let j = 0; j < newChoice.scores.length; j++) {
                    const score = newChoice.scores[j];

                    score.idx = generateId(0, 5, 's');
                    scoreSet.add(score.idx);
                    if (newChoice.isSelectableMultiple) {
                        delete score.isActiveMul;
                        delete score.isActiveMulMinus;
                    } else {
                        delete score.isActive;
                    }
                    delete score.setValue;
                    deleteDiscount(score);
                }

                for (let j = 0; j < newChoice.addons.length; j++) {
                    const addon = newChoice.addons[j];

                    addon.parentId = newChoice.id;
                }

                if (!localChoice.dRowAddSufReq) {
                    for (let j = 0; j < newChoice.requireds.length; j++) {
                        const req = newChoice.requireds[j];

                        if (req.type === 'id') {
                            const reqId = req.reqId.split('/ON#');
                            const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                            if (reqId.length > 1) {
                                req.reqId = `${baseId}/ON#${reqId[1]}`;
                            } else {
                                req.reqId = baseId;
                            }
                        } else if (req.type === 'or') {
                            for (let k = 0; k < req.orRequired.length; k++) {
                                const orReq = req.orRequired[k];

                                if (typeof orReq.req !== 'undefined') {
                                    const reqId = orReq.req.split('/ON#');
                                    const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                    if (reqId.length > 1) {
                                        orReq.req = `${baseId}/ON#${reqId[1]}`;
                                    } else {
                                        orReq.req = baseId;
                                    }
                                }
                            }
                        }

                        if (typeof req.requireds !== 'undefined') {
                            for (let k = 0; k < req.requireds.length; k++) {
                                const iReq = newChoice.requireds[j];

                                if (iReq.type === 'id') {
                                    const reqId = iReq.reqId.split('/ON#');
                                    const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                    if (reqId.length > 1) {
                                        iReq.reqId = `${baseId}/ON#${reqId[1]}`;
                                    } else {
                                        iReq.reqId = baseId;
                                    }
                                } else if (iReq.type === 'or') {
                                    for (let l = 0; l < iReq.orRequired.length; l++) {
                                        const orReq = iReq.orRequired[l];

                                        if (typeof orReq.req !== 'undefined') {
                                            const reqId = orReq.req.split('/ON#');
                                            const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                            if (reqId.length > 1) {
                                                orReq.req = `${baseId}/ON#${reqId[1]}`;
                                            } else {
                                                orReq.req = baseId;
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    for (let j = 0; j < newChoice.scores.length; j++) {
                        const score = newChoice.scores[j];

                        if (typeof score.requireds !== 'undefined') {
                            for (let k = 0; k < score.requireds.length; k++) {
                                const req = score.requireds[k];

                                if (req.type === 'id') {
                                    const reqId = req.reqId.split('/ON#');
                                    const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                    if (reqId.length > 1) {
                                        req.reqId = `${baseId}/ON#${reqId[1]}`;
                                    } else {
                                        req.reqId = baseId;
                                    }
                                } else if (req.type === 'or') {
                                    for (let l = 0; l < req.orRequired.length; l++) {
                                        const orReq = req.orRequired[l];

                                        if (typeof orReq.req !== 'undefined') {
                                            const reqId = orReq.req.split('/ON#');
                                            const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                            if (reqId.length > 1) {
                                                orReq.req = `${baseId}/ON#${reqId[1]}`;
                                            } else {
                                                orReq.req = baseId;
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    for (let j = 0; j < newChoice.addons.length; j++) {
                        const addon = newChoice.addons[j];

                        if (typeof addon.requireds !== 'undefined') {
                            for (let k = 0; k < addon.requireds.length; k++) {
                                const req = addon.requireds[k];

                                if (req.type === 'id') {
                                    const reqId = req.reqId.split('/ON#');
                                    const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                    if (reqId.length > 1) {
                                        req.reqId = `${baseId}/ON#${reqId[1]}`;
                                    } else {
                                        req.reqId = baseId;
                                    }
                                } else if (req.type === 'or') {
                                    for (let l = 0; l < req.orRequired.length; l++) {
                                        const orReq = req.orRequired[l];

                                        if (typeof orReq.req !== 'undefined') {
                                            const reqId = orReq.req.split('/ON#');
                                            const baseId = `${reqId[0].split('/D#')[0]}${suffix}`;

                                            if (reqId.length > 1) {
                                                orReq.req = `${baseId}/ON#${reqId[1]}`;
                                            } else {
                                                orReq.req = baseId;
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (!localChoice.dRowAddSufFunc) {
                    if (newChoice.activateOtherChoice && typeof newChoice.activateThisChoice !== 'undefined') {
                        const aList = newChoice.activateThisChoice.split(',');
                        let newList = '';

                        for (let j = 0; j < aList.length; j++) {
                            const aId = aList[j].split('/ON#');
                            const baseId = `${aId[0].split('/D#')[0]}${suffix}`;

                            if (aId.length > 1) {
                                newList += `${baseId}/ON#${aId[1]},`;
                            } else {
                                newList += `${baseId},`;
                            }
                        }
                        newChoice.activateThisChoice = newList;
                    }

                    if (newChoice.deactivateOtherChoice && typeof newChoice.deactivateThisChoice !== 'undefined') {
                        const aList = newChoice.deactivateThisChoice.split(',');
                        let newList = '';

                        for (let j = 0; j < aList.length; j++) {
                            const aId = aList[j].split('/ON#');
                            const baseId = `${aId[0].split('/D#')[0]}${suffix}`;

                            if (aId.length > 1) {
                                newList += `${baseId}/ON#${aId[1]},`;
                            } else {
                                newList += `${baseId},`;
                            }
                        }
                        newChoice.deactivateThisChoice = newList;
                    }

                    if (newChoice.duplicateRow && typeof newChoice.duplicateRowId !== 'undefined' && typeof newChoice.duplicateRowPlace !== 'undefined') {
                        const osId = newChoice.duplicateRowId;
                        const otId = newChoice.duplicateRowPlace;

                        newChoice.duplicateRowId = `${osId.split('/D')[0]}${suffix}`;
                        newChoice.duplicateRowPlace = `${otId.split('/D')[0]}${suffix}`;
                    }
                }

                if (newChoice.backpackBtnRequirement) {
                    if (typeof app.hideBackpackBtn !== 'undefined') {
                        app.hideBackpackBtn += 1;
                    } else {
                        delete newChoice.backpackBtnRequirement;
                    }
                }

                if (tRow.isBackpack) {
                    choiceMap.set(newChoice.id, {choice: app.backpack[tRow.index + 1].objects[i], row: app.backpack[tRow.index + 1]});
                } else {
                    choiceMap.set(newChoice.id, {choice: app.rows[tRow.index + 1].objects[i], row: app.rows[tRow.index + 1]});
                }

                if (newChoice.groups) {
                    for (let j = 0; j < newChoice.groups.length; j++) {
                        let group = groupMap.get(newChoice.groups[j]);
                        if (typeof group !== 'undefined') {
                            let elementIndex = group.elements.indexOf(newChoice.id);
                            if (elementIndex === -1) group.elements.push(newChoice.id);
                        }
                    }
                }
                if (newChoice.objectDesignGroups) {
                    for (let j = 0; j < newChoice.objectDesignGroups.length; j++) {
                        let dGroup = objectDesignMap.get(newChoice.objectDesignGroups[j]);
                        if (typeof dGroup !== 'undefined') {
                            let elementIndex = dGroup.elements.indexOf(newChoice.id);
                            if (elementIndex === -1) dGroup.elements.push(newChoice.id);
                        }
                    }
                }
            }
        }
    }
}
