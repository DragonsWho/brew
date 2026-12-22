// The author's projects in the save slots of this browser.
import { app } from '$core/store/state/app.svelte';
import { getSelectedObjectId } from '$core/store/text/labels';
import { deleteDB, entries, openDB } from '$core/store/persist/idb';
import { createSlots } from '$core/store/persist/saves.svelte';
import { compatSlot, projectForSlot } from '$lib/compat/session.svelte';

export const projectSlots = createSlots('cyoaStore', () => {
    app.activated = getSelectedObjectId().split(',');
    return { app: projectForSlot(), compat: compatSlot() };
}, { isOn: () => !!app.autoSaveIsOn, minutes: () => app.autoSaveInterval });

/** ICC Plus 1 kept one auto save in a database of its own; it becomes ours, once. */
async function takeOldAutoSave() {
    const old = await openDB('ICCPlus', { autoSave: undefined });
    const saved = (await entries(old, 'autoSave')).find(({ key }) => key === '1')?.value;
    old.close();
    if (saved) await projectSlots.keepOldAutoSave(typeof saved === 'string' ? JSON.parse(saved) : saved);
    await deleteDB('ICCPlus');
}

export async function initProjectSlots() {
    await projectSlots.init();
    try {
        await takeOldAutoSave();
    } catch (error) {
        console.error(error);
    }
}
