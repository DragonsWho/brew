// Viewer only: what the reader has changed in Settings survives a reload. Games of one site share the storage, so only
// changed values are kept: the rest stays as the author of each game has set it.
import { app } from '../state/app.svelte';
import { viewerSettings } from '../state/ui.svelte';

const KEY = 'reader-settings'; // upstream keeps all values of the last game under 'settings'
const OWNER: Record<string, () => Record<string, any>> = {
    ...Object.fromEntries(['objectsPerRow', 'smallerScreenPx', 'minimizeTemplate', 'enableHalfRow', 'buildAutoSaveIsOn', 'buildAutoSaveInterval',
        'preloadImages', 'showMusicPlayer', 'cropperPosition'].map((key) => [key, () => app])),
    allowDeselect: () => viewerSettings,
    isSingleFile: () => viewerSettings,
    backPackWidth: () => app.styling,
};

export const currentSettings = () => Object.fromEntries(Object.entries(OWNER).map(([key, owner]) => [key, owner()[key]]));

function stored(): Record<string, unknown> {
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
    } catch {
        return {};
    }
}

export function keepChangedSettings(before: Record<string, unknown>) {
    const changed = Object.entries(currentSettings()).filter(([key, value]) => value !== before[key]);
    if (changed.length > 0) localStorage.setItem(KEY, JSON.stringify({ ...stored(), ...Object.fromEntries(changed) }));
}

export function restoreSettings() {
    const saved = stored();
    for (const [key, value] of Object.entries(saved)) if (OWNER[key]) OWNER[key]()[key] = value;
    if ('allowDeselect' in saved) applyAllowDeselect();
}

/** "Allow Deselecting Choices in Backpack". */
export function applyAllowDeselect() {
    for (const row of app.backpack) if (row.isResultRow) row.isInfoRow = !viewerSettings.allowDeselect;
}
