// Hooks an app installs at startup so shared store code never imports app-specific code.
// The editor installs them in main.ts (installEditorHooks); the viewer installs none.
export const appHooks: {
    // Restart the project autosave timer (editor).
    restartAutoSave?: () => void;
    // Global keydown handler for editor shortcuts; load.ts (un)binds it per project setting.
    shortcut?: (e: KeyboardEvent) => void;
} = {};
