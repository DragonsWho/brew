import { many, t } from './words.svelte';
import { app, groupMap, objectDesignMap } from '$core/store/state/app.svelte';
import { deleteDiscount } from '$core/store/engine/discount';
import type { Row, Choice, SelectableAddon, Addon, Requireds } from '$core/store/types';
import { exportData } from './import-export';
import { openMenu, showSnack } from './ui-misc';
import { foreignId, settle, shareClip } from './shared-clip';
import { copyOf, insertAddons, insertChoice, joinGroup, resetScores } from './objects';

// The clipboards live in the project (app.tmp…), so they survive a save. Order: the numbers of clearClipboard.
const CLIPBOARDS = [
    ['tmpRow', 'Row'], ['tmpChoice', 'Choice'], ['tmpRequired', 'Requirement'], ['tmpScore', 'Score'],
    ['tmpAddon', 'Addon'], ['tmpGroup', 'Group'], ['tmpDesignGroup', 'Design Group'],
] as const;
type Clipboard = (typeof CLIPBOARDS)[number][0];

export function clearClipboard(type: number) {
    const [key, name] = CLIPBOARDS[type];
    app[key] = [];
    showSnack(t('{} clipboard cleared.', name));
}

function copy(key: Clipboard, list: unknown[] | undefined) {
    if (!list?.length) {
        showSnack(t('Nothing to copy.'));
        return;
    }
    (app as Record<string, unknown>)[key] = copyOf(list);
    shareClip(key, list);
    showSnack(t('Copied to clipboard.'));
}

/** What the clipboard holds, as copies of its own; says so if there is nothing. */
function pasted<K extends Clipboard>(key: K): NonNullable<typeof app[K]> | undefined {
    const list = app[key];
    if (!list?.length) {
        showSnack(t('The clipboard is empty.'));
        return undefined;
    }
    return copyOf(list) as NonNullable<typeof app[K]>;
}

export function leftOut(count: number) {
    if (count) showSnack(t('{} {} this game does not have: left out.', count, many(count, 'requirement names a choice', 'requirements name choices')));
}

export function pasteObject(row: Row, num: number) {
    const choices = pasted('tmpChoice');
    if (!choices) return;
    leftOut(settle(choices));
    insertChoice(row, choices[0], num === -1 ? undefined : num, foreignId());
}
function copyObject(localChoice: Choice) {
    const choice = copyOf(localChoice);
    choice.isActive = false;
    delete choice.forcedActivated;
    delete choice.appliedDisChoices;
    choice.scores?.forEach(deleteDiscount);
    copy('tmpChoice', [choice]);
}
function copyScores(data: Choice | SelectableAddon) {
    const scores = copyOf(data.scores ?? []);
    scores.forEach(deleteDiscount);
    copy('tmpScore', scores);
}
function pasteScore(data: Choice | SelectableAddon) {
    const scores = pasted('tmpScore');
    if (!scores) return;
    resetScores(scores);
    data.scores ??= [];
    data.scores.push(...scores);
}
function pasteAddon(row: Row, choice: Choice) {
    const addons = pasted('tmpAddon');
    if (addons) insertAddons(row, choice, addons);
}
/** Those that write themselves for a group stay with it. */
export const copyRequired = (list: Requireds[]) => copy('tmpRequired', list.filter((req) => !req.editorGroup));
export function pasteRequired(data: { requireds: Requireds[] }) {
    data.requireds ??= [];
    data.requireds.push(...pasted('tmpRequired') ?? []);
}
function pasteGroup(data: Choice | SelectableAddon) {
    for (const id of pasted('tmpGroup') ?? []) if (groupMap.has(id)) joinGroup(data, 'groups', id);
}
function pasteDesignGroup(choice: Choice) {
    for (const id of pasted('tmpDesignGroup') ?? []) if (objectDesignMap.has(id)) joinGroup(choice, 'objectDesignGroups', id);
}

// The menus of the toolbar buttons (right click).
export function choiceContext(e: MouseEvent, row: Row, choice: Choice) {
    openMenu(e, {
        copy: () => copyObject(choice), paste: () => pasteObject(row, choice.index), clear: () => clearClipboard(1), export: () => exportData(choice, 'choice'),
        importType: 'choice', importNum: choice.index + 1, parent: row,
    });
}
export function requiredContext(e: MouseEvent, data: Row | Choice | Addon) {
    openMenu(e, {
        copy: () => copy('tmpRequired', data.requireds), paste: () => pasteRequired(data), clear: () => clearClipboard(2), export: () => exportData(data.requireds, 'req'),
        importType: 'req', parent: data,
    });
}
export function scoreContext(e: MouseEvent, data: Choice | SelectableAddon) {
    openMenu(e, {
        copy: () => copyScores(data), paste: () => pasteScore(data), clear: () => clearClipboard(3), export: () => exportData(data.scores, 'score'),
        importType: 'score', parent: data,
    });
}
export function addonContext(e: MouseEvent, row: Row, choice: Choice) {
    openMenu(e, {
        copy: () => copy('tmpAddon', choice.addons), paste: () => pasteAddon(row, choice), clear: () => clearClipboard(4), export: () => exportData(choice.addons, 'addon'),
        importType: 'addon', parent: choice,
    });
}
export function groupContext(e: MouseEvent, data: Choice | SelectableAddon) {
    openMenu(e, { copy: () => copy('tmpGroup', data.groups), paste: () => pasteGroup(data), clear: () => clearClipboard(5) });
}
export function dGroupContext(e: MouseEvent, choice: Choice) {
    openMenu(e, { copy: () => copy('tmpDesignGroup', choice.objectDesignGroups), paste: () => pasteDesignGroup(choice), clear: () => clearClipboard(6) });
}

export const copyAddon = (addon: Addon) => copy('tmpAddon', [addon]);
