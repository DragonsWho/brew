// The project as the players need it.
import { app } from '$core/store/state/app.svelte';
import { isOfGame, read, readRow, readTop } from '$lib/store/editor/tree';

type Obj = Record<string, any>;

/** The open game as its author has made it: nothing taken, the points of the start, no rows that play has copied. A copy, read only. */
export function authorProject(): any {
    const rowsOf = (rows: any[] = []) => rows.filter((row) => !/\/D#\d+$/.test(row.id)).map((row) => ({ ...readRow(row), objects: row.objects.map((card: any) => read(card, undefined)) }));
    const project: Obj = {};
    for (const key of Object.keys(app)) if (isOfGame(key) && key !== 'rows' && key !== 'backpack') {
        const value = readTop(app, key, undefined);
        if (value !== undefined) project[key] = value;
    }
    return { ...project, rows: rowsOf(app.rows), backpack: rowsOf(app.backpack), activated: [] };
}

// Texts, looks, sounds: nothing the rules of a game look at. Words stay: a requirement can ask for one.
const NOT_PLAYED = new Set(['title', 'text', 'titleText', 'debugTitle', 'image', 'defaultImage', 'styling', 'talk', 'textRules', 'beforeText', 'afterText', 'editorNote', 'editorFree', 'imageSourceTooltip',
    'customCSS', 'googleFonts', 'customFonts', 'soundEffects', 'bgmId', 'setBgmIsOn', 'useSfx', 'viewerConfig', 'rowDesignGroups', 'objectDesignGroups', 'activated', 'autoSaveIsOn', 'buildAutoSaveIsOn', 'enableShortcut',
    'negativeImage', 'scoreBeforeText', 'scoreAfterText', 'wordPromptText', 'customText', 'isEditModeOn']);
/** A copy without them, a small part of a project. */
export function lighten(value: any): any {
    if (Array.isArray(value)) return value.map(lighten);
    if (!value || typeof value !== 'object') return typeof value === 'string' && value.startsWith('data:') ? '' : value;
    const out: Obj = {};
    for (const key of Object.keys(value)) {
        if (typeof value[key] === 'function') continue;
        if (!NOT_PLAYED.has(key)) out[key] = lighten(value[key]);
        else if (key === 'styling') out[key] = {}; // the loading fills it
        else if (key === 'title' || key === 'text' || key === 'image' || key === 'titleText' || key === 'debugTitle' || key === 'beforeText' || key === 'afterText') out[key] = '';
    }
    if (out.rows) out.activated = [];
    return out;
}
