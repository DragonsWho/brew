// The keys of the editor and what they do. The author can choose others (Arrange); kept in this browser. Written by the place of the key
// (KeyZ), so that they work in every layout.
export type Deed = 'undo' | 'redo' | 'save' | 'find' | 'copy' | 'cut' | 'paste';
export const DEEDS: [Deed, string][] = [['undo', 'Undo'], ['redo', 'Redo'], ['save', 'Keep in this browser'], ['find', 'Find anything'], ['copy', 'Onto the shelf: the card under the mouse'], ['cut', 'Onto the shelf and out of the game'], ['paste', 'Put the last one under the mouse']];
const START: Record<Deed, string[]> = { undo: ['Ctrl+KeyZ'], redo: ['Ctrl+KeyY', 'Ctrl+Shift+KeyZ'], save: ['Ctrl+KeyS'], find: ['Ctrl+KeyK', 'Ctrl+KeyQ'], copy: ['Ctrl+KeyC'], cut: ['Ctrl+KeyX'], paste: ['Ctrl+KeyV'] }; // gitleaks:allow
const KEY = 'brew-keys';

function read(): Record<Deed, string[]> {
    const own = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } })();
    return Object.fromEntries(DEEDS.map(([id]) => [id, Array.isArray(own[id]) ? own[id].filter((one: unknown) => typeof one === 'string') : [...START[id]]])) as Record<Deed, string[]>;
}
export const keys = $state<{ of: Record<Deed, string[]>; /** Waits for its new key: until then none does anything. */ asked?: Deed }>({ of: read() });
function store(next: Record<Deed, string[]> | undefined) {
    keys.of = next ?? structuredClone(START);
    try { if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { /* storage off: until the page is closed */ }
}
export const startKeys = () => store(undefined);
export const areChanged = () => JSON.stringify(keys.of) !== JSON.stringify(START);

export function comboOf(e: KeyboardEvent): string | undefined {
    if (/^(Control|Meta|Shift|Alt)/.test(e.code) || !e.code) return;
    return [(e.ctrlKey || e.metaKey) && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.code].filter(Boolean).join('+');
}
export const isKey = (e: KeyboardEvent, id: Deed) => !keys.asked && keys.of[id].includes(comboOf(e) ?? '');
/** Copy, cut and paste of the browser itself: it tells of them by events of their own, with its clipboard. */
export const isUsual = (id: 'copy' | 'cut' | 'paste') => keys.of[id].includes(START[id][0]);
/** A key alone would come in the way of writing. */
export const canBe = (combo: string) => /^(Ctrl|Alt)\+/.test(combo) || /^(Shift\+)?F\d+$/.test(combo);
/** It does one thing: the one that had it goes without. */
export function setKey(id: Deed, combo: string) {
    const next = Object.fromEntries(DEEDS.map(([other]) => [other, other === id ? [combo] : keys.of[other].filter((one) => one !== combo)]));
    store(next as Record<Deed, string[]>);
}
const isMac = typeof navigator !== 'undefined' && /Mac|iP(hone|ad)/.test(navigator.platform);
export const showKey = (combo: string) => combo.replace(/\b(Key|Digit)(?=\w$)/, '').replace('Ctrl', isMac ? '⌘' : 'Ctrl');
