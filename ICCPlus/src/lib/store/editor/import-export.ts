import { z } from 'zod';
import JSZip from 'jszip';
import { removeNulls, AppSchema, RowSchema, ChoiceSchema, AddonSchema, ScoreSchema, RequiredSchema } from '$core/store/format/schema';
import { rowMap, app, choiceMap } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { getTimestamp, checkDupId, generateId } from '$core/store/text/labels';
import { initializeApp } from '$core/store/format/load';
import { migrateReq } from '$core/store/format/migrate';
import { type Row, type Choice, type Addon, type Score, type Requireds } from '$core/store/types';
import { compatMark, engineName, openCompat } from '$lib/compat/session.svelte';
import { menuVariables } from './state.svelte';
import { insertAddons, insertChoice, insertRow, resetScores, type NewId } from './objects';
import { renameRefs } from './refs';
import { showSnack } from './ui-misc';

export async function loadFromDisk(valueTypeFiles: FileList | null) {
    if (valueTypeFiles) {
        const file = valueTypeFiles[0];
        const ext = file.type === 'application/json' ? 'json' : (file.type === 'application/x-zip-compressed' || file.type === 'application/zip' || file.name.endsWith('.zip')) ? 'zip' : 'error';
        const reader = new FileReader;
        
        showSnack('Loading data...');
        reader.onload = async () => {
            try {
                if (!reader.result) return;

                if (ext === 'json') {
                    const raw = JSON.parse(reader.result as string);
                    const mark = compatMark(raw);
                    if (mark) {
                        const src = await openCompat(raw, mark);
                        showSnack(`This game was made for ${engineName(src)}. It keeps its own engine.`);
                        return;
                    }
                    const cleanedData = removeNulls(raw);
                    const parsed = AppSchema.safeParse(cleanedData);

                    if (parsed.success) {
                        await initializeApp(parsed.data);
                        showSnack('Data loaded successfully.');
                    } else {
                        showSnack('Failed to load data.');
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
                            showSnack('Data loaded successfully.');
                        } else {
                            showSnack('Failed to load data.');
                            console.error(parsed.error);
                        }
                    }
                }
            } catch (error) {
                showSnack('Failed to load data.');
                console.error(error);
            }
        }
        
        if (ext === 'json') {
            reader.readAsText(file);
        } else if (ext === 'zip') {
            reader.readAsArrayBuffer(file);
        } else {
            showSnack('Invalid file type.');
        }
    }
}
export function exportData(data: Row | Choice | Addon[] | Score[] | Requireds[], type: string) {
    if (Array.isArray(data) && data.length === 0) {
        showSnack(`Cannot export empty data.`);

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

    showSnack(`The exported ${type} has been downloaded.`);
}
// Requirements of an imported element (its own, its scores', addons' and choices') in today's format.
function migrateReqs(node: any, version: string | undefined) {
    for (const req of node.requireds ?? []) migrateReq(req, version);
    for (const key of ['objects', 'addons', 'scores']) for (const child of node[key] ?? []) migrateReqs(child, version);
}

const IMPORTS = {
    row: ['Row', RowSchema], choice: ['Choice', ChoiceSchema], addon: ['Addon', z.array(AddonSchema)],
    score: ['Score', z.array(ScoreSchema)], req: ['Requirement', z.array(RequiredSchema)],
} as const;

/** Adds the content of an exported file: a row at `num`, a choice at `num` of the row `parent`, the rest at the end of `parent`. */
export function importElement(type: keyof typeof IMPORTS, content: any, num: number, parent: Row | Choice | Addon | null) {
    const { version } = content;
    delete content.version;
    const data = IMPORTS[type][1].parse(content) as any;
    for (const item of Array.isArray(data) ? data : [data]) {
        if (type === 'req') migrateReq(item, version);
        else migrateReqs(item, version);
    }

    const renamed = { choice: new Map<string, string>(), row: new Map<string, string>() };
    const keepId: NewId = (old, kind) => {
        const id = old ? checkDupId(old, kind === 'row' ? rowMap : choiceMap) : generateId(0, kind === 'row' ? app.rowIdLength : app.objectIdLength, kind);
        if (old && id !== old) renamed[kind === 'row' ? 'row' : 'choice'].set(old, id);
        return id;
    };
    if (type === 'row') {
        renameRefs(insertRow(app.rows, data, num, keepId), renamed);
    } else if (type === 'choice') {
        renameRefs(insertChoice(parent as Row, data, num, keepId), renamed);
    } else if (type === 'addon') {
        const choice = parent as Choice;
        renameRefs(insertAddons(choiceMap.get(choice.id)!.row, choice, data, keepId), renamed);
    } else if (type === 'score') {
        resetScores(data);
        const choice = parent as Choice;
        choice.scores ??= [];
        choice.scores.push(...data);
    } else {
        parent!.requireds.push(...data);
    }
}

export async function importData(valueTypeFiles: FileList | null, num: number, type: string, parent: Row | Choice | Addon | null = null) {
    if (!valueTypeFiles) return;
    const file = valueTypeFiles[0];
    if (!(type in IMPORTS) || !file.name.endsWith(`.${type}`)) {
        showSnack('Invalid file type.');
        return;
    }
    const kind = type as keyof typeof IMPORTS;
    showSnack('Loading data...');
    try {
        const content = removeNulls(JSON.parse(await file.text()));
        if (kind !== 'row' && !parent) return;
        importElement(kind, content, num, parent);
        showSnack(`${IMPORTS[kind][0]} Imported successfully.`);
    } catch (error) {
        showSnack('Failed to import data.');
        console.error(error);
    } finally {
        menuVariables.importType = '';
        menuVariables.parent = null;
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
