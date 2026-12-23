// The new interface (Studio) is a set of flags, one per change. It opens by itself; ?classic opens the interface of ICC Plus 2
// (every flag off), ?lab the panel with the flags as they were left, ?lab=studio Studio with that panel in its menu.
import { NOTES } from './notes';

const KEY = 'cafeicc-lab';

const query = new URLSearchParams(location.search);

/** The panel of flags is for those who work on the editor. */
export const labEnabled = query.has('lab');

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
    if (query.has('classic')) return {};
    if (labEnabled && query.get('lab') !== 'studio') return load();
    const flags: Record<string, boolean> = {};
    const without = query.get('without')?.split(',') ?? [];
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

export function lab(id: string): boolean {
    return !!labFlags[id];
}

/** The list of flags; Studio opens it from its menu. */
export const labPanel = $state({ isOpen: false });
