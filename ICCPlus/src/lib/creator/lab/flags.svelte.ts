// The new interface (Studio) is a set of flags, one per change. It opens by itself; ?classic opens the interface of ICC Plus 2
// (every flag off), ?lab the panel with the flags as they were left, ?lab=studio Studio with that panel in its menu.
import { NOTES } from './notes';

const KEY = 'cafeicc-lab';

const query = new URLSearchParams(location.search);

/** ?lab=next: Studio as it is, with a panel of the proposals that are not decided yet (notes with `isNext`). */
export const isNext = query.get('lab') === 'next';
const NEXT_KEY = 'brew-lab-next';
export const SHOWN = NOTES.filter((note) => !!note.isNext === isNext);

/** The panel of flags is for those who work on the editor. */
export const labEnabled = query.has('lab');

function load(key = KEY): Record<string, boolean> {
    try {
        const raw = JSON.parse(localStorage.getItem(key) || '{}');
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
    if (labEnabled && !isNext && query.get('lab') !== 'studio') return load();
    const flags: Record<string, boolean> = {};
    const without = query.get('without')?.split(',') ?? [];
    // ?next=a,b: those proposals, for tests.
    // A proposal newer than what this browser keeps is on: it was added to be looked at.
    const kept = load(NEXT_KEY), isNew = (id: string) => !query.has('next') && Object.keys(kept).length > 0 && !(id in kept);
    const asked = isNext ? { ...kept, ...Object.fromEntries((query.get('next')?.split(',') ?? []).map((id) => [id, true])) } : {} as Record<string, boolean>;
    for (const note of NOTES) flags[note.id] = note.isNext ? !!asked[note.id] || isNext && !note.startOff && isNew(note.id) : recommended(note.id) && !without.includes(note.id);
    return flags;
}

export const labFlags = $state<Record<string, boolean>>(initialFlags());

export function setFlag(id: string, value: boolean) {
    labFlags[id] = value;
    const kept = isNext ? Object.fromEntries(SHOWN.map((note) => [note.id, !!labFlags[note.id]])) : labFlags;
    try { localStorage.setItem(isNext ? NEXT_KEY : KEY, JSON.stringify(kept)); } catch { /* storage off: session only */ }
}

export function setAll(value: boolean) {
    for (const n of SHOWN) setFlag(n.id, value && !n.startOff);
}

export function studioPreset() {
    for (const note of NOTES) if (!note.isNext) setFlag(note.id, recommended(note.id));
}

export function lab(id: string): boolean {
    return !!labFlags[id];
}

/** The list of flags; Studio opens it from its menu. */
export const labPanel = $state({ isOpen: false });
