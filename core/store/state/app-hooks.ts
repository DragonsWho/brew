import type { Category } from '../types';

// Set by each app at startup (main.ts, before mount) so shared store code never imports app code.
// Editor: installEditorHooks() in store/editor/install.ts. Viewer: profile only.
export const appHooks: {
    // Which app runs: shared code branches on it where the two apps behave differently on purpose.
    profile?: 'editor' | 'viewer';
    // The project as the author has made it, whatever is played now (editor); the viewer knows it from loading.
    unplayed?: () => any;
    // Restart the project autosave timer (editor).
    restartAutoSave?: () => void;
    // Global keydown handler for editor shortcuts; load.ts (un)binds it per project setting.
    shortcut?: (e: KeyboardEvent) => void;
    // initializeApp, previous project being dropped (editor: clear categories).
    onProjectReset?: () => void;
    // initializeApp, everything is in place (editor: the history of edits begins here).
    onProjectLoaded?: () => void;
    // initializeApp, before the project's fonts are loaded (editor: reset the font picker list).
    onFontsReset?: () => void;
    // initializeApp, for each google font of the project (editor: add it to the font picker list).
    onGoogleFont?: (name: string) => void;
    // initializeApp, the project's categories (editor: fill categoryMap).
    onCategories?: (categories: Category[]) => void;
} = {};
