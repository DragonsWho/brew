import { t } from './words.svelte';
import { z } from 'zod';
import JSZip from 'jszip';
import { removeNulls, RowSchema, ChoiceSchema, AddonSchema, ScoreSchema, RequiredSchema } from '$core/store/format/schema';
import { rowMap, app, choiceMap } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { getTimestamp, checkDupId, generateId } from '$core/store/text/labels';
import { initializeApp } from '$core/store/format/load';
import { NotAProject, readProject } from '$core/store/format/read';
import { migrateReq } from '$core/store/format/migrate';
import { type Row, type Choice, type Addon, type Score, type Requireds } from '$core/store/types';
import { compatMark, engineName, openCompat } from '$lib/compat/session.svelte';
import { menuVariables } from './state.svelte';
import { insertAddons, insertChoice, insertRow, resetScores, type NewId } from './objects';
import { renameRefs } from './refs';
import { showSnack } from './ui-misc';
import { projectFromZip } from './zip-images';
import { saveFile } from '$core/store/util/save-file';

/** Opens a project: a game saved from the compatibility mode goes on with its own engine. */
async function openProject(raw: any) {
    const mark = compatMark(raw);
    if (mark) {
        const src = await openCompat(raw, mark);
        showSnack(t('This game was made for {}. It keeps its own engine.', engineName(src)));
        return;
    }
    const { project, mended } = readProject(raw);
    await initializeApp(project);
    if (mended.length) console.warn('Mended in this project:', mended);
    showSnack(!mended.length ? t('Data loaded successfully.') : t('Opened. {}{}.', mended.length > 1 ? t('{} broken places in the file were mended, the first:', mended.length) + ' ' : t('One broken place in the file was mended: '), mended[0]));
}

/** True if a project was opened. */
export async function loadFromDisk(files: FileList | null): Promise<boolean> {
    const file = files?.[0];
    if (!file) return false;
    const isJson = file.type === 'application/json' || file.name.endsWith('.json');
    if (!isJson && !/zip/.test(file.type) && !file.name.endsWith('.zip')) {
        showSnack(t('Invalid file type.'));
        return false;
    }
    showSnack(t('Loading data...'));
    try {
        const raw = isJson ? JSON.parse(await file.text()) : await projectFromZip(await JSZip.loadAsync(await file.arrayBuffer()));
        if (raw) await openProject(raw);
        else showSnack(t('There is no project.json in this archive.'));
        return !!raw;
    } catch (error) {
        showSnack(error instanceof NotAProject ? error.message : t('Failed to load data.'));
        console.error(error);
        return false;
    }
}
export function exportData(data: Row | Choice | Addon[] | Score[] | Requireds[], type: string) {
    if (Array.isArray(data) && data.length === 0) {
        showSnack(t('Cannot export empty data.'));

        return;
    }
    const name = !Array.isArray(data) && 'id' in data ? data.id || type : type;
    saveFile(JSON.stringify({ version: appVersion, ...data }), `${name}_${getTimestamp()}.${type}`);
    showSnack(t('The exported {} has been downloaded.', type));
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
        showSnack(t('Invalid file type.'));
        return;
    }
    const kind = type as keyof typeof IMPORTS;
    showSnack(t('Loading data...'));
    try {
        const content = removeNulls(JSON.parse(await file.text()));
        if (kind !== 'row' && !parent) return;
        importElement(kind, content, num, parent);
        showSnack(t('{} Imported successfully.', IMPORTS[kind][0]));
    } catch (error) {
        showSnack(t('Failed to import data.'));
        console.error(error);
    } finally {
        menuVariables.importType = '';
        menuVariables.parent = null;
    }
}
