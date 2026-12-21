import { z } from 'zod';
import JSZip from 'jszip';
import { removeNulls, AppSchema, RowSchema, ChoiceSchema, AddonSchema, ScoreSchema, RequiredSchema } from '$core/store/format/schema';
import { appVersion, rowMap, app, choiceMap, scoreSet, groupMap, objectDesignMap, rowDesignMap } from '$core/store/state/app.svelte';
import { getTimestamp, checkDupId, generateId } from '$core/store/text/labels';
import { deleteDiscount } from '$core/store/engine/discount';
import { initializeApp } from '$core/store/format/load';
import { migrateReq } from '$core/store/format/migrate';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { type Row, type Choice, type Addon, type Score, type Requireds, type SelectableAddon } from '$core/store/types';
import { menuVariables } from './state.svelte';

export async function loadFromDisk(valueTypeFiles: FileList | null) {
    if (valueTypeFiles) {
        const file = valueTypeFiles[0];
        const ext = file.type === 'application/json' ? 'json' : (file.type === 'application/x-zip-compressed' || file.type === 'application/zip' || file.name.endsWith('.zip')) ? 'zip' : 'error';
        const reader = new FileReader;
        
        snackbarVariables.labelText = 'Loading data...';
        snackbarVariables.isOpen = true;
        reader.onload = async () => {
            try {
                if (!reader.result) return;

                if (ext === 'json') {
                    const cleanedData = removeNulls(JSON.parse(reader.result as string));
                    const parsed = AppSchema.safeParse(cleanedData);

                    if (parsed.success) {
                        await initializeApp(parsed.data);
                        snackbarVariables.labelText = 'Data loaded successfully.';
                        snackbarVariables.isOpen = true;
                    } else {
                        snackbarVariables.labelText = 'Failed to load data.';
                        snackbarVariables.isOpen = true;
                        console.error(parsed.error);
                    }
                } else if (ext === 'zip') {
                    const zip = await new JSZip().loadAsync(reader.result as ArrayBuffer);
                    const requests: Promise<void>[] = [];
                    const imgMap: Map<string, string> = new Map();
                    let jFile: JSZip.JSZipObject | undefined;

                    for (const fileName of Object.keys(zip.files)) {
                        const zFile = zip.files[fileName];

                        if (fileName.endsWith('.json')) {
                            jFile = zFile;
                        } else if (/\.[^\.]+$/.test(fileName)) {
                            requests.push(
                                zFile.async('blob').then((blob) => {
                                    return new Promise<void>((resolve) => {
                                        const r = new FileReader();
                                        r.onload = () => {
                                            const mimeType = getMimeFromBlob(fileName);
                                            const dataUrl = (r.result as string).replace(
                                                'data:application/octet-stream',
                                                `data:${mimeType}`
                                            );
                                            imgMap.set(fileName, dataUrl);
                                            resolve();
                                        }
                                        r.readAsDataURL(blob);
                                    });
                                })
                            );
                        }
                    }
                    await Promise.all(requests);

                    if (jFile) {
                        const jsonStr = await jFile.async('string');
                        const cleanedData = removeNulls(JSON.parse(jsonStr));
                        const parsed = AppSchema.safeParse(cleanedData);

                        if (parsed.success) {
                            await initializeApp(parsed.data);
                            replaceImages(imgMap);
                            snackbarVariables.labelText = 'Data loaded successfully.';
                            snackbarVariables.isOpen = true;
                        } else {
                            snackbarVariables.labelText = 'Failed to load data.';
                            snackbarVariables.isOpen = true;
                            console.error(parsed.error);
                        }
                    }
                }
            } catch (error) {
                snackbarVariables.labelText = 'Failed to load data.';
                snackbarVariables.isOpen = true;
                console.error(error);
            }
        }
        
        if (ext === 'json') {
            reader.readAsText(file);
        } else if (ext === 'zip') {
            reader.readAsArrayBuffer(file);
        } else {
            snackbarVariables.labelText = 'Invalid file type.';
            snackbarVariables.isOpen = true;
        }
    }
}
export function exportData(data: Row | Choice | Addon[] | Score[] | Requireds[], type: string) {
    if (Array.isArray(data) && data.length === 0) {
        snackbarVariables.labelText = `Cannot export empty data.`;
        snackbarVariables.isOpen = true;

        return;
    }
    const saveData = { version: appVersion, ...data };
    const str = JSON.stringify(saveData);
    const blob = new Blob([str], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const filename = `${!Array.isArray(data) && 'id' in data ? data.id || type : type}_${getTimestamp()}.${type}`;
    
    a.href = url;
    a.download = filename;
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    snackbarVariables.labelText = `The exported ${type} has been downloaded.`;
    snackbarVariables.isOpen = true;
}
const idMaps = new Map<string, string>();
function importRequirement(req: Requireds) {
    if (req.reqId !== '') {
        const newId = idMaps.get(req.reqId);
        if (typeof newId !== 'undefined') {
            req.reqId = newId;
        }
    }
    if (req.orRequireds) {
        for (let i = 0; i < req.orRequireds.length; i++) {
            const orReq = req.orRequireds[i];
            const newId = idMaps.get(orReq.reqId);
            if (typeof newId !== 'undefined') {
                orReq.reqId = newId;
            }
        }
    }
    if (req.requireds) {
        for (let i = 0; i < req.requireds.length; i++) {
            const innerReq = req.requireds[i];
            const newId = idMaps.get(innerReq.reqId);
            if (typeof newId !== 'undefined') {
                innerReq.reqId = newId;
            }
        }
    }
}
function importChoice(localChoice: Choice | SelectableAddon) {
    if (typeof localChoice.activateThisChoice !== 'undefined') {
        const actList = localChoice.activateThisChoice.split(',');
        const newList: string[] = [];

        for (let i = 0; i < actList.length; i++) {
            const val = actList[i].split('/ON#');
            let newId = idMaps.get(val[0]);

            if (typeof newId !== 'undefined') {
                if (val.length > 1) newId = newId + val[1];
                newList.push(newId);
            } else {
                newList.push(actList[i]);
            }
        }

        localChoice.activateThisChoice = newList.join(',');
    }

    if (typeof localChoice.deactivateThisChoice !== 'undefined') {
        const actList = localChoice.deactivateThisChoice.split(',');
        const newList: string[] = [];

        for (let i = 0; i < actList.length; i++) {
            const val = actList[i].split('/ON#');
            let newId = idMaps.get(val[0]);

            if (typeof newId !== 'undefined') {
                if (val.length > 1) newId = newId + val[1];
                newList.push(newId);
            } else {
                newList.push(actList[i]);
            }
        }

        localChoice.deactivateThisChoice = newList.join(',');
    }

    if (typeof localChoice.discountChoices !== 'undefined') {
        for (let i = 0; i < localChoice.discountChoices.length; i++) {
            const newId = idMaps.get(localChoice.discountChoices[i]);

            if (typeof newId !== 'undefined') {
                localChoice.discountChoices[i] = newId;
            }
        }
    }

    if (typeof localChoice.requireds !== 'undefined') {
        for (let i = 0; i < localChoice.requireds.length; i++) {
            const req = localChoice.requireds[i];

            importRequirement(req);
        }
    }

    if (typeof localChoice.scores !== 'undefined') {
        for (let i = 0; i < localChoice.scores.length; i++) {
            const score = localChoice.scores[i];
            
            for (let j = 0; j < score.requireds.length; j++) {
                const req = score.requireds[j];

                importRequirement(req);
            }
        }
    }

    if (typeof localChoice.addons !== 'undefined') {
        for (let i = 0; i < localChoice.addons.length; i++) {
            const addon = localChoice.addons[i] as Addon;

            for (let j = 0; j < addon.requireds.length; j++) {
                const req = addon.requireds[j];

                importRequirement(req);
            }

            if (addon.isSelectable) {
                importChoice(addon);
            }
        }
    }
}
export async function importData(valueTypeFiles: FileList | null, num: number, type: string, parent: Row | Choice | Addon | null = null) {
    if (valueTypeFiles) {
        const file = valueTypeFiles[0];
        const ext = file.name.endsWith(`.${type}`) ? type : 'error';
        const reader = new FileReader;
        
        snackbarVariables.labelText = 'Loading data...';
        snackbarVariables.isOpen = true;
        reader.onload = async () => {
            try {
                if (!reader.result) return;

                const cleanedData = removeNulls(JSON.parse(reader.result as string));
                const version = cleanedData.version;

                delete cleanedData.version;

                if (ext === 'row') {
                    const parsed = RowSchema.safeParse(cleanedData);

                    if (parsed.success) {
                        const clone = parsed.data as Row;
                        const rowId = clone.id;

                        clone.id = checkDupId(rowId, rowMap);
                        app.rows.splice(num, 0, clone);
                        app.rows[num].index = num;

                        rowMap.set(clone.id, app.rows[num]);

                        if (rowId !== clone.id) idMaps.set(clone.id, rowId);

                        if (typeof clone.requireds !== 'undefined') {
                            for (let i = 0; i < clone.requireds.length; i++) {
                                const req = clone.requireds[i];
                                migrateReq(req, version);
                            }
                        }
                        
                        for (let i = 0; i < app.rows[num].objects.length; i++) {
                            const cChoice = app.rows[num].objects[i];
                            const choiceId = cChoice.id;

                            cChoice.id = checkDupId(choiceId, choiceMap);
                            cChoice.index = i;
                            cChoice.isActive = false;
                            delete cChoice.forcedActivated;
                            delete cChoice.appliedDisChoices;

                            if (choiceId !== cChoice.id) idMaps.set(cChoice.id, choiceId);

                            choiceMap.set(cChoice.id, {choice: app.rows[num].objects[i], row: app.rows[num]});

                            for (let j = 0; j < cChoice.scores.length; j++) {
                                const score = cChoice.scores[j];

                                score.idx = generateId(0, 5, 's');
                                scoreSet.add(score.idx);
                                if (clone.isSelectableMultiple) {
                                    delete score.isActiveMul;
                                    delete score.isActiveMulMinus;
                                } else {
                                    delete score.isActive;
                                }
                                delete score.setValue;
                                deleteDiscount(score);
                            }

                            if (typeof cChoice.requireds !== 'undefined') {
                                for (let j = 0; j < cChoice.requireds.length; j++) {
                                    const req = cChoice.requireds[j];
                                    migrateReq(req, version);
                                }
                            }

                            for (let j = 0; j < cChoice.addons.length; j++) {
                                const addon = cChoice.addons[j];
                                const addonId = addon.id;

                                addon.parentId = cChoice.id;
                                if (addon.isSelectable) {
                                    addon.id = checkDupId(addonId, choiceMap);
                                    addon.isActive = false;
                                    delete addon.forcedActivated;
                                    delete addon.appliedDisChoices;

                                    if (addonId !== addon.id) idMaps.set(addon.id, addonId);

                                    if (addon.backpackBtnRequirement) {
                                        if (typeof app.hideBackpackBtn !== 'undefined') {
                                            app.hideBackpackBtn += 1;
                                        } else {
                                            delete addon.backpackBtnRequirement;
                                        }
                                    }

                                    if (typeof addon.scores !== 'undefined') {
                                        for (let k = 0; k < addon.scores.length; k++) {
                                            const score = addon.scores[k];

                                            score.idx = generateId(0, 5, 's');
                                            scoreSet.add(score.idx);
                                            if (addon.isSelectableMultiple) {
                                                delete score.isActiveMul;
                                                delete score.isActiveMulMinus;
                                            } else {
                                                delete score.isActive;
                                            }
                                            delete score.setValue;
                                            deleteDiscount(score);
                                        }
                                    }
                                    choiceMap.set(addon.id, {choice: app.rows[num].objects[i].addons[j] as SelectableAddon, row: app.rows[num]});
                                }

                                if (typeof addon.requireds !== 'undefined') {
                                    for (let k = 0; k < addon.requireds.length; k++) {
                                        const req = addon.requireds[k];
                                        migrateReq(req, version);
                                    }
                                }
                            }

                            if (cChoice.backpackBtnRequirement) {
                                if (typeof app.hideBackpackBtn !== 'undefined') {
                                    app.hideBackpackBtn += 1;
                                } else {
                                    delete cChoice.backpackBtnRequirement;
                                }
                            }

                            if (cChoice.groups) {
                                for (let j = 0; j < cChoice.groups.length; j++) {
                                    const group = groupMap.get(cChoice.groups[j]);
                                    if (typeof group !== 'undefined') {
                                        const elementIndex = group.elements.indexOf(cChoice.id);
                                        if (elementIndex === -1) group.elements.push(cChoice.id);
                                    }
                                }
                            }

                            if (cChoice.objectDesignGroups) {
                                for (let j = 0; j < cChoice.objectDesignGroups.length; j++) {
                                    const dGroup = objectDesignMap.get(cChoice.objectDesignGroups[j]);
                                    if (typeof dGroup !== 'undefined') {
                                        const elementIndex = dGroup.elements.indexOf(cChoice.id);
                                        if (elementIndex === -1) dGroup.elements.push(cChoice.id);
                                    }
                                }
                            }
                        }

                        if (app.rows[num].groups) {
                            for (let i = 0; i < app.rows[num].groups.length; i++) {
                                const group = groupMap.get(app.rows[num].groups[i]);
                                if (typeof group !== 'undefined') {
                                    const elementIndex = group.rowElements.indexOf(app.rows[num].id);
                                    if (elementIndex === -1) group.rowElements.push(app.rows[num].id);
                                }
                            }
                        }

                        if (app.rows[num].rowDesignGroups) {
                            for (let i = 0; i < app.rows[num].rowDesignGroups.length; i++) {
                                const dGroup = rowDesignMap.get(app.rows[num].rowDesignGroups[i]);
                                if (typeof dGroup !== 'undefined') {
                                    const elementIndex = dGroup.elements.indexOf(app.rows[num].id);
                                    if (elementIndex === -1) dGroup.elements.push(app.rows[num].id);
                                }
                            }
                        }

                        for (let i = num + 1; i < app.rows.length; i++) {
                            app.rows[i].index = i;
                        }

                        for (let i = 0; i < app.rows[num].objects.length; i++) {
                            const cChoice = app.rows[num].objects[i];

                            importChoice(cChoice);
                        }

                        snackbarVariables.labelText = 'Row Imported successfully.';
                        snackbarVariables.isOpen = true;
                    } else {
                        throw parsed.error;
                    }
                } else if (parent) {
                    if (ext === 'choice') {
                        const parsed = ChoiceSchema.safeParse(cleanedData);

                        if (parsed.success) {
                            const row = parent as Row;
                            const clone = parsed.data as Choice;
                            const choiceId = clone.id;
                            
                            clone.isActive = false;
                            clone.id = checkDupId(choiceId, choiceMap);
                            delete clone.forcedActivated;
                            delete clone.appliedDisChoices;

                            if (choiceId !== clone.id) idMaps.set(clone.id, choiceId);

                            for (let i = 0; i < clone.scores.length; i++) {
                                const score = clone.scores[i];

                                score.idx = generateId(0, 5, 's');
                                scoreSet.add(score.idx);
                                if (clone.isSelectableMultiple) {
                                    delete score.isActiveMul;
                                    delete score.isActiveMulMinus;
                                } else {
                                    delete score.isActive;
                                }
                                delete score.setValue;
                                deleteDiscount(score);
                            }

                            if (typeof clone.requireds !== 'undefined') {
                                for (let i = 0; i < clone.requireds.length; i++) {
                                    const req = clone.requireds[i];
                                    migrateReq(req, version);
                                }
                            }

                            for (let i = 0; i < clone.addons.length; i++) {
                                const addon = clone.addons[i];
                                const addonId = addon.id;

                                addon.parentId = clone.id;
                                if (addon.isSelectable) {
                                    addon.id = checkDupId(addonId, choiceMap);
                                    addon.isActive = false;
                                    delete addon.forcedActivated;
                                    delete addon.appliedDisChoices;

                                    if (addonId !== addon.id) idMaps.set(addon.id, addonId);

                                    if (addon.backpackBtnRequirement) {
                                        if (typeof app.hideBackpackBtn !== 'undefined') {
                                            app.hideBackpackBtn += 1;
                                        } else {
                                            delete addon.backpackBtnRequirement;
                                        }
                                    }

                                    if (typeof addon.scores !== 'undefined') {
                                        for (let j = 0; j < addon.scores.length; j++) {
                                            const score = addon.scores[j];

                                            score.idx = generateId(0, 5, 's');
                                            scoreSet.add(score.idx);
                                            if (addon.isSelectableMultiple) {
                                                delete score.isActiveMul;
                                                delete score.isActiveMulMinus;
                                            } else {
                                                delete score.isActive;
                                            }
                                            delete score.setValue;
                                            deleteDiscount(score);
                                        }
                                    }
                                }

                                if (typeof addon.requireds !== 'undefined') {
                                    for (let j = 0; j < addon.requireds.length; j++) {
                                        const req = clone.requireds[j];
                                        migrateReq(req, version);
                                    }
                                }
                            }

                            if (clone.backpackBtnRequirement) {
                                if (typeof app.hideBackpackBtn !== 'undefined') {
                                    app.hideBackpackBtn += 1;
                                } else {
                                    delete clone.backpackBtnRequirement;
                                }
                            }

                            row.objects.splice(num, 0, clone);
                            choiceMap.set(clone.id, {choice: row.objects[num], row: row});
                            for (let i = 0; i < clone.addons.length; i++) {
                                const addon = clone.addons[i];

                                if (addon.isSelectable) choiceMap.set(addon.id, {choice: row.objects[num].addons[i] as SelectableAddon, row: row});
                            }

                            if (clone.groups) {
                                for (let i = 0; i < clone.groups.length; i++) {
                                    const group = groupMap.get(clone.groups[i]);
                                    if (typeof group !== 'undefined') {
                                        const elementIndex = group.elements.indexOf(clone.id);
                                        if (elementIndex === -1) group.elements.push(clone.id);
                                    }
                                }
                            }
                            if (clone.objectDesignGroups) {
                                for (let i = 0; i < clone.objectDesignGroups.length; i++) {
                                    const dGroup = objectDesignMap.get(clone.objectDesignGroups[i]);
                                    if (typeof dGroup !== 'undefined') {
                                        const elementIndex = dGroup.elements.indexOf(clone.id);
                                        if (elementIndex === -1) dGroup.elements.push(clone.id);
                                    }
                                }
                            }

                            for (let i = num; i < row.objects.length; i++) {
                                row.objects[i].index = i;
                            }

                            importChoice(row.objects[num]);

                            snackbarVariables.labelText = 'Choice Imported successfully.';
                            snackbarVariables.isOpen = true;
                        } else {
                            throw parsed.error;
                        }
                    } else if (ext === 'addon') {
                        const parsed = z.array(AddonSchema).safeParse(cleanedData);

                        if (parsed.success) {
                            const clone = parsed.data as Addon[];
                            const choice = parent as Choice;
                            const cMap = choiceMap.get(choice.id);
                            if (typeof cMap !== 'undefined') {
                                const row = cMap.row;

                                for (let i = 0; i < clone.length; i++) {
                                    const addon = clone[i];
                                    const addonId = addon.id;

                                    clone[i].parentId = parent.id;

                                    if (addon.isSelectable) {
                                        addon.id = checkDupId(addonId, choiceMap);
                                        addon.isActive = false;
                                        delete addon.forcedActivated;
                                        delete addon.appliedDisChoices;

                                        if (addonId !== addon.id) idMaps.set(addon.id, addonId);

                                        if (addon.backpackBtnRequirement) {
                                            if (typeof app.hideBackpackBtn !== 'undefined') {
                                                app.hideBackpackBtn += 1;
                                            } else {
                                                delete addon.backpackBtnRequirement;
                                            }
                                        }

                                        if (typeof addon.scores !== 'undefined') {
                                            for (let j = 0; j < addon.scores.length; j++) {
                                                const score = addon.scores[j];

                                                score.idx = generateId(0, 5, 's');
                                                scoreSet.add(score.idx);
                                                if (addon.isSelectableMultiple) {
                                                    delete score.isActiveMul;
                                                    delete score.isActiveMulMinus;
                                                } else {
                                                    delete score.isActive;
                                                }
                                                delete score.setValue;
                                                deleteDiscount(score);
                                            }
                                        }
                                    }

                                    if (typeof addon.requireds !== 'undefined') {
                                        for (let j = 0; j < addon.requireds.length; j++) {
                                            const req = addon.requireds[j];
                                            migrateReq(req, version);
                                        }
                                    }

                                    choice.addons.push(addon);
                                    if (addon.isSelectable) choiceMap.set(addon.id, {choice: choice.addons[i] as SelectableAddon, row: row});
                                }

                                for (let i = num; i < choice.addons.length; i++) {
                                    const addon = choice.addons[i];

                                    if (addon.isSelectable) {
                                        importChoice(addon);
                                    }
                                }

                                snackbarVariables.labelText = 'Addon Imported successfully.';
                                snackbarVariables.isOpen = true;
                            } else {
                                snackbarVariables.labelText = 'Failed Import Addon.';
                                snackbarVariables.isOpen = true;
                            }
                        } else {
                            throw parsed.error;
                        }
                    } else if (ext === 'score') {
                        const parsed = z.array(ScoreSchema).safeParse(cleanedData);

                        if (parsed.success) {
                            const clone = parsed.data as Score[];
                            const choice = parent as Choice;

                            for (let i = 0; i < clone.length; i++) {
                                const score = clone[i];

                                score.idx = generateId(0, 5, 's');
                                scoreSet.add(score.idx);
                                if (choice.isSelectableMultiple) {
                                    delete score.isActiveMul;
                                    delete score.isActiveMulMinus;
                                } else {
                                    delete score.isActive;
                                }
                                delete score.setValue;
                                deleteDiscount(score);

                                choice.scores.push(score);

                                if (typeof score.requireds !== 'undefined') {
                                    for (let j = 0; j < score.requireds.length; j++) {
                                        const req = score.requireds[j];
                                        migrateReq(req, version);
                                    }
                                }
                            }
                            snackbarVariables.labelText = 'Score Imported successfully.';
                            snackbarVariables.isOpen = true;
                        } else {
                            throw parsed.error;
                        }
                    } else if (ext === 'req') {
                        const parsed = z.array(RequiredSchema).safeParse(cleanedData);

                        if (parsed.success) {
                            const clone = parsed.data as Requireds[];

                            for (let i = 0; i < clone.length; i++) {
                                migrateReq(clone[i], version);
                            }
                            parent.requireds.push(...clone);
                            snackbarVariables.labelText = 'Requirement Imported successfully.';
                            snackbarVariables.isOpen = true;
                        } else {
                            throw parsed.error;
                        }
                    }
                }
            } catch (error) {
                snackbarVariables.labelText = 'Failed to import data.';
                snackbarVariables.isOpen = true;
                console.error(error);
            } finally {
                menuVariables.importType = '';
                menuVariables.parent = null;
                idMaps.clear();
            }
        }
        
        if (ext === 'row' || ext === 'choice' || ext === 'addon' || ext === 'score' || ext === 'req') {
            reader.readAsText(file);
        } else {
            snackbarVariables.labelText = 'Invalid file type.';
            snackbarVariables.isOpen = true;
        }
    }
}
function getMimeFromBlob(str: string) {
    const ext = str.split('.').pop()?.toLowerCase();
    const mt: Record<string, string> = {
        jpg: 'image/jpeg',
        svg: 'image/svg+xml',
        ico: 'image/x-icon'
    }

    return ext ? (mt[ext] || `image/${ext}`) : 'application/octet-stream';
}
function replaceFields(obj: any, keysToReplace: string[], imgMap: Map<string, string>) {
    for (let i = 0; i < keysToReplace.length; i++) {
        const key = keysToReplace[i];

        if (typeof obj[key] === 'string') {
            const img = imgMap.get(obj[key]);

            if (img) {
                obj[key] = img;
            }
        }
    }
}
function replaceImages(imgMap: Map<string, string>) {
    const styleKeysToReplace = ['backgroundImage', 'rowBackgroundImage', 'objectBackgroundImage', 'addonBackgroundImage', 'rowBorderImage', 'objectBorderImage', 'addonBorderImage'];
    const imageKeyToReplace = ['image'];
    const choiceKeysToReplace = ['image', 'bgImage'];

    replaceFields(app.styling, styleKeysToReplace, imgMap);

    for (let i = 0; i < app.rows.length; i++) {
        const row = app.rows[i];

        if (typeof row.styling !== 'undefined') {
            replaceFields(row.styling, styleKeysToReplace, imgMap);
        }
        replaceFields(row, imageKeyToReplace, imgMap);

        for (let j = 0; j < row.objects.length; j++) {
            const choice = row.objects[j];

            if (typeof choice.styling !== 'undefined') {
                replaceFields(choice.styling, styleKeysToReplace, imgMap);
            }
            replaceFields(choice, choiceKeysToReplace, imgMap);

            for (let k = 0; k < choice.addons.length; k++) {
                const addon = choice.addons[k];

                replaceFields(addon, choiceKeysToReplace, imgMap);
            }
        }
    }
    
    for (let i = 0; i < app.backpack.length; i++) {
        const row = app.backpack[i];

        if (typeof row.styling !== 'undefined') {
            replaceFields(row.styling, styleKeysToReplace, imgMap)
        }
        replaceFields(row, imageKeyToReplace, imgMap);

        for (let j = 0; j < row.objects.length; j++) {
            const choice = row.objects[j];

            if (typeof choice.styling !== 'undefined') {
                replaceFields(choice.styling, styleKeysToReplace, imgMap);
            }
            replaceFields(choice, choiceKeysToReplace, imgMap);

            for (let k = 0; k < choice.addons.length; k++) {
                const addon = choice.addons[k];

                replaceFields(addon, choiceKeysToReplace, imgMap);
            }
        }
    }

    if (typeof app.rowDesignGroups !== 'undefined') {
        for (let i = 0; i < app.rowDesignGroups.length; i++) {
            const dGroup = app.rowDesignGroups[i];

            if (typeof dGroup.styling !== 'undefined') {
                replaceFields(dGroup.styling, styleKeysToReplace, imgMap);
            }
        }
    }

    if (typeof app.objectDesignGroups !== 'undefined') {
        for (let i = 0; i < app.objectDesignGroups.length; i++) {
            const dGroup = app.objectDesignGroups[i];

            if (typeof dGroup.styling !== 'undefined') {
                replaceFields(dGroup.styling, styleKeysToReplace, imgMap);
            }
        }
    }

    if (typeof app.viewerConfig !== 'undefined') {
        replaceFields(app.viewerConfig, ['loadingBgImage', 'favicon'], imgMap);
    }
}
