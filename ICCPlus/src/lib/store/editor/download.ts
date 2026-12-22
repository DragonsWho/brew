import { app } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { getTimestamp, getSelectedObjectId } from '$core/store/text/labels';
import { nameIds } from './readable-ids';
import { nameGroups } from './requirements';
import { tidyFonts } from './fonts';
import { saveFile } from '$core/store/util/save-file';
import { compatSource, engineName, projectToSave } from '$lib/compat/session.svelte';

export async function saveToDisk() {
    try {
        nameIds();
        nameGroups();
        const fonts = compatSource.value ? undefined : tidyFonts();
        if (fonts) await fonts;
        app.activated = getSelectedObjectId().split(',');
        saveFile(JSON.stringify(projectToSave()), `project_${getTimestamp()}.json`);
        const src = compatSource.value;
        snackbarVariables.labelText = src ? `Saved for its own engine: ${engineName(src)}.` : `The latest viewer version is ${appVersion}.`;
        snackbarVariables.isOpen = true;
    } catch (e) {
        console.error('Failed to save the file: ', e);
        snackbarVariables.labelText = `Failed to save the file. Please check the Console tab (F12) for details.`;
        snackbarVariables.isOpen = true;
    }
}
