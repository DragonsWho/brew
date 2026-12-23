import { forgetPlays } from './test-play.svelte';
import { forgetCrowds } from './players.svelte';
import { appHooks } from '$core/store/state/app-hooks';
import { app, rowMap } from '$core/store/state/app.svelte';
import { categoryMap, textFonts } from './state.svelte';
import type { Category } from '$core/store/types';
import { projectSlots } from './project-slots';
import { listFonts } from './fonts';
import { forgetSteps, pauseHistory } from './history.svelte';
import { setShortcut } from './ui-misc';
import { closeCompat } from '$lib/compat/session.svelte';

// Called once by the editor app before mount.
export function installEditorHooks() {
    // The backpack row is registered at startup, before any project loads (editor only).
    rowMap.set(app.backpack[0].id, app.backpack[0]);
    appHooks.profile = 'editor';
    appHooks.onProjectReset = () => {
        categoryMap.clear();
        closeCompat();
        pauseHistory();
    };
    appHooks.onProjectLoaded = () => { forgetSteps(); forgetPlays(); forgetCrowds(); };
    appHooks.onFontsReset = () => {
        textFonts.splice(0, textFonts.length, 'Times New Roman', 'Arial', 'Roboto', 'Courier New', 'Courier', 'Verdana', 'Georgia', 'Comic Sans MS', 'Candara', 'Arial Black', 'Impact', 'Helvetica', 'Calibri', 'Cambria', 'Trebuchet MS', 'Tahoma');
        listFonts();
    };
    appHooks.onGoogleFont = (name: string) => {
        if (textFonts.indexOf(name) === -1) textFonts.push(name);
    };
    appHooks.onCategories = (categories: Category[]) => {
        for (let i = 0; i < categories.length; i++) {
            const cat = categories[i];

            categoryMap.set(`${cat.type}_${cat.idx}`, cat);
        }
    };
    appHooks.restartAutoSave = () => void projectSlots.restartAutoSave();
    appHooks.shortcut = setShortcut;
}
