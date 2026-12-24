// Ids people can read, made of the titles: they stand in the builds players share. A choice gets its id once and keeps
// it, or saved builds would lose the choice. New games are named while they are saved; an old one only when asked.

import { compatSource } from '$lib/compat/session.svelte';
import { app } from '$core/store/state/app.svelte';
import { checkInitId } from '$core/store/text/labels';
import { plainText } from '$core/store/text/html';
import { saveFile } from '$core/store/util/save-file';
import type { Choice, Row, SelectableAddon } from '$core/store/types';
import { setChoiceId, setRowId } from './objects';
import { renameRefs } from './refs';

const MADE = /^(row|choice|addon)-[a-z0-9]{4,6}$/;
const MAYBE_MADE = /^((row|choice|addon)-[a-z0-9]{4,6}|[a-z0-9]{4})$/; // older engines: no kind in front
const LONGEST = 28;

/** "The Last Dream!" -> the-last-dream, in any alphabet. */
export function slug(title: string) {
    let text = '';
    for (const word of plainText(title).normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []) {
        if (text && text.length + word.length >= LONGEST) break;
        text += (text && '-') + [...word].slice(0, LONGEST).join('');
    }
    return text;
}
function free(base: string, isNumbered = false) {
    for (let n = isNumbered ? 1 : 0; ; n++) {
        const id = n === 0 ? base : isNumbered || n > 1 ? `${base}-${n}` : '';
        if (id && !MADE.test(id) && !checkInitId(id)) return id;
    }
}

/** The shelf keeps ids, too (shelf.svelte.ts). */
export const renamed: { on?: (ids: { choice: Map<string, string>; row: Map<string, string> }) => void } = {};
/** Names what still has a made-up id. `all`: also in a game that did not start with readable ids. Returns how many. */
export function nameIds(all = false) {
    // A game that keeps its own engine is saved as changes to its original file, which are found by id.
    if (compatSource.value || !all && !app.editorReadableIds) return 0;
    const made = all && !app.editorReadableIds ? MAYBE_MADE : MADE;
    const choices = new Map<string, string>(), rows = new Map<string, string>(), named = new Set<string>();
    const isMade = (id: string) => made.test(id) && !named.has(id);
    // An untouched "Choice" gets its name when it has a title; one without a title is called after its row.
    const nameOf = (obj: Row | Choice | SelectableAddon, untouched: string) => !all && obj.title === untouched ? undefined : slug(obj.title) || slug(obj.debugTitle ?? '');
    const nameChoice = (choice: Choice | SelectableAddon, row: Row, untouched: string, parent: string) => {
        if (!isMade(choice.id)) return;
        const name = nameOf(choice, untouched);
        if (name === undefined || !name && isMade(parent) && !all) return;
        const from = choice.id, id = name ? free(name) : free(isMade(parent) ? 'choice' : parent, true);
        setChoiceId(choice, row, from, id);
        choices.set(from, id);
        named.add(id);
    };
    for (const row of [...app.rows, ...app.backpack]) {
        const name = isMade(row.id) && nameOf(row, app.defaultRowTitle);
        if (name) {
            const from = row.id, id = free(name);
            setRowId(row, from, id);
            rows.set(from, id);
            named.add(id);
        }
        for (const choice of row.objects) {
            nameChoice(choice, row, app.defaultChoiceTitle, row.id);
            for (const addon of choice.addons ?? []) if (addon.isSelectable) nameChoice(addon as SelectableAddon, row, app.defaultAddonTitle, choice.id);
        }
    }
    if (all) app.editorReadableIds = true;
    if (choices.size + rows.size === 0) return 0;
    renameRefs(app, { choice: choices, row: rows });
    renamed.on?.({ choice: choices, row: rows });
    if (app.customCSS) app.customCSS = app.customCSS.replace(/\.(choice|row)-([\w-]+)/g, (all, kind, id) => `.${kind}-${(kind === 'row' ? rows : choices).get(id) ?? id}`);
    return choices.size + rows.size;
}

function escapeCsv(str: string) {
    if (typeof str === 'undefined' || str === '') return '';

    let result = str;

    if (/^[=+\-@]/.test(result)) result = "'" + result;

    result = result.replace(/"/g, '""');

    if (/[",\n\r\t]/.test(result) || /^\s/.test(result) || /\s$/.test(result)) result = `"${result}"`;

    return result;
}

/** All ids with the titles, for a table. */
export function idsAsCsv() {
    const fields = ['id', 'title', 'debugTitle'] as const, lines: string[] = [fields.join(',')];
    const line = (item: Record<string, any>) => lines.push(fields.map((field) => escapeCsv(item[field])).join(','));
    for (const row of app.rows) {
        line(row);
        for (const choice of row.objects) {
            line(choice);
            for (const addon of choice.addons ?? []) if (addon.isSelectable) line(addon);
        }
        lines.push('');
    }
    saveFile('\uFEFF' + lines.join('\n'), 'data.csv', 'text/csv;charset=utf-8');
}
