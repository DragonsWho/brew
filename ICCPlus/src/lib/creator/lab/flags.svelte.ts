// UI lab (phase 5 prototypes): each proposed UI change sits behind its own flag. Without the lab
// (production build without ?lab) every flag reads false, so the editor is exactly upstream.
// The author turns flags on one by one in the floating panel and decides what to keep.
import { NOTES } from './notes';

const KEY = 'cafeicc-lab';

// The lab exists in dev builds, or in any build opened with ?lab in the URL.
export const labEnabled: boolean = (() => {
    try {
        return import.meta.env.DEV || new URLSearchParams(location.search).has('lab');
    } catch {
        return false;
    }
})();

function load(): Record<string, boolean> {
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
        return typeof raw === 'object' && raw ? raw : {};
    } catch {
        return {};
    }
}

function recommended(id: string) {
    return !['drawer-labels', 'start-card', 'settings-scope'].includes(id);
}

function initialFlags() {
    if (!labEnabled) return {};
    if (new URLSearchParams(location.search).get('lab') !== 'studio') return load();
    const flags: Record<string, boolean> = {};
    const without = new URLSearchParams(location.search).get('without')?.split(',') ?? [];
    for (const note of NOTES) flags[note.id] = recommended(note.id) && !without.includes(note.id);
    return flags;
}

export const labFlags = $state<Record<string, boolean>>(initialFlags());

export function setFlag(id: string, value: boolean) {
    labFlags[id] = value;
    try { localStorage.setItem(KEY, JSON.stringify(labFlags)); } catch { /* storage off: session only */ }
}

export function setAll(value: boolean) {
    for (const n of NOTES) setFlag(n.id, value && !n.startOff);
}

export function studioPreset() {
    for (const note of NOTES) setFlag(note.id, recommended(note.id));
}

// True only when the lab is on AND the flag is set: use this in components.
export function lab(id: string): boolean {
    return labEnabled && !!labFlags[id];
}

/** The list of flags; Studio opens it from its menu. */
export const labPanel = $state({ isOpen: false });
