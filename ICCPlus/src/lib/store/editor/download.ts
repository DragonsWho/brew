import { app } from '$core/store/state/app.svelte';
import { appVersion } from '$core/store/constants';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { getTimestamp, getSelectedObjectId } from '$core/store/text/labels';
import { compatSource, engineName, projectToSave } from '$lib/compat/session.svelte';

export function saveToDisk() {
    try {
        app.activated = getSelectedObjectId().split(',');
        const tempApp = projectToSave();

        const saveData = JSON.stringify(tempApp);
        const blob = new Blob([saveData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const filename = `project_${getTimestamp()}.json`;

        a.href = url;
        a.download = filename;
        a.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
        const src = compatSource.value;
        snackbarVariables.labelText = src ? `Saved for its own engine: ${engineName(src)}.` : `The latest viewer version is ${appVersion}.`;
        snackbarVariables.isOpen = true;
    } catch (e) {
        console.error('Failed to save the file: ', e);
        snackbarVariables.labelText = `Failed to save the file. Please check the Console tab (F12) for details.`;
        snackbarVariables.isOpen = true;
    }
}
