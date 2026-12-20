import { appHooks } from '../state/app-hooks';
import { app, rowMap } from '../state/app.svelte';
import { cyoaAbortController, autoSave } from './autosave';
import { setShortcut } from './ui-misc';

// Called once by the editor app before mount.
export function installEditorHooks() {
    // The backpack row is registered at startup, before any project loads (editor only).
    rowMap.set(app.backpack[0].id, app.backpack[0]);
    appHooks.restartAutoSave = () => {
        if (cyoaAbortController) {
            cyoaAbortController.abort();
        }
        autoSave();
    };
    appHooks.shortcut = setShortcut;
}
