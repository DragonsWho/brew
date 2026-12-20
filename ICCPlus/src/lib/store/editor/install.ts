import { appHooks } from '../state/app-hooks';
import { cyoaAbortController, autoSave } from './autosave';
import { setShortcut } from './ui-misc';

// Called once by the editor app before mount.
export function installEditorHooks() {
    appHooks.restartAutoSave = () => {
        if (cyoaAbortController) {
            cyoaAbortController.abort();
        }
        autoSave();
    };
    appHooks.shortcut = setShortcut;
}
