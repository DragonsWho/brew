// The frame an author arranges (lab own-bar): which tools the toolbar has and where it stands, what the menu has, at which side the panels open.
// Kept in this browser, never in the project.
import { lab } from './flags.svelte';

/** `path`: the icon, 24 x 24; `drag`: it can be dragged onto the page (InsertTools). */
type Tool = { name: string; label?: string; what: string; path: string; drag?: 'row' | 'choice' | 'price' };
export const TOOLS: Record<string, Tool> = {
    menu: { name: 'Menu', what: 'The menu of the project', path: 'M4 6h16M4 12h16M4 18h16' },
    row: { name: 'Row', label: 'Insert row', what: 'A new row; drag it to its place', path: 'M3 3h18v8H3zM3 17h9m5-4v8m-4-4h8', drag: 'row' },
    choice: { name: 'Card', label: 'Insert choice', what: 'A new card; drag it to its place', path: 'M12 20H3V4h18v8M7 8h10M7 12h5m5 1v8m-4-4h8', drag: 'choice' },
    price: { name: 'Price', label: 'Insert price', what: 'Drop it on a card', path: 'M3 12V4h8l10 10-8 7zM7.500 8h.01', drag: 'price' },
    marks: { name: 'Marks', label: 'Mark cards', what: 'Several times, only a text, groups', path: 'M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7zM20 13h-5a2 2 0 0 0-2 2v5' },
    get clipboard(): Tool {
        return lab('shelf') ? { name: 'Shelf', what: 'Cards, sections, requirements and prices at hand: drag them there and back', path: 'M3 11V9.500A4.500 4.500 0 0 1 7.500 5h9A4.500 4.500 0 0 1 21 9.500V11M3 11h7M14 11h7M3 11v8h18v-8M10 9.500h4v4.500h-4z' }
            : { name: 'Clipboard', what: 'What was copied: a card, a section, requirements', path: 'M9 3h6v4H9zM15 5h4v16H5V5h4' };
    },
    point: { name: 'Points', label: 'New points', what: 'A new kind of points', path: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.500v7M8.500 12h7' },
    look: { name: 'Look', label: 'Paint', what: 'Colors, fonts, frames', path: 'M20 3L9.500 13.500M7 13.500c-3 0-3.500 2-3.500 4S3 20.500 2 21c5 .8 8-1 8-4 0-2-1.200-3.500-3-3.500z' },
    scene: { name: 'Scene', what: 'Then click a card or a row: a background and somebody on it', path: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15.500 8.500h.01' },
    lists: { name: 'Lists', label: 'Points and lists', what: 'Points, groups, words, sounds', path: 'M4 6h.01M9 6h11M4 12h.01M9 12h11M4 18h.01M9 18h11' },
    check: { name: 'Check', what: 'Broken rules, test builds', path: 'M4 12l5 5L20 6' },
    save: { name: 'Save', label: 'Save and open', what: 'File, drafts, web page', path: 'M12 3v12M7 10l5 5 5-5M4 19h16' },
    settings: { name: 'Settings', what: 'Settings of the game', path: 'M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0' },
    find: { name: 'Find', what: 'Any section, card or tool (Ctrl+K)', path: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20' },
    undo: { name: 'Undo', what: 'Ctrl+Z', path: 'M9 4L4 9L9 14M4 9H14a5.500 5.500 0 0 1 0 11h-3' },
    redo: { name: 'Redo', what: 'Ctrl+Shift+Z', path: 'M15 4L20 9L15 14M20 9H10a5.500 5.500 0 0 0 0 11h3' },
    play: { name: 'Play', label: 'Play as a reader', what: 'The game as the player sees it', path: 'M7 4l13 8-13 8z' },
};
const LINES = ['-1', '-2', '-3']; // thin lines between tools
export const isLine = (id: string) => id[0] === '-';
/** The button of the menu has a place of its own: the corner. */
export const TOOL_IDS = [...Object.keys(TOOLS).filter((id) => id !== 'menu'), ...LINES];
export const MENU_IDS = ['play', 'look', 'lists', 'check', 'save', 'find', 'sections'];
export const nameOfTool = (id: string) => (isLine(id) ? 'A line' : id === 'sections' ? 'List of sections' : ['row', 'choice', 'price', 'look'].includes(id) ? TOOLS[id].name : TOOLS[id].label ?? TOOLS[id].name);

export type Side = 'left' | 'top' | 'right';
/** `bottom`: a part of the bar with the points. */
export type Place = Side | 'bottom' | 'free';
export type Setup = { place: Place; /** Where it stands when it is free. */ x: number; y: number; /** Free: lying, not upright. */ isFlat: boolean; isNamed: boolean; tools: string[]; menu: string[]; panels: Side;
    /** At the bottom the tools and the points are two groups: how far the middle of each is from the middle of the bar. Nothing: the points in the middle, the tools between them and the left end. */ toolsX?: number; pointsX?: number };

const START: Setup = {
    place: 'bottom', x: 200, y: 200, isFlat: true, isNamed: false, panels: 'left',
    tools: ['row', 'choice', 'price', 'marks', 'clipboard', '-1', 'look', '-2', 'undo', 'redo'],
    menu: ['play', 'look', 'lists', 'check', 'save', 'sections', 'find'],
};
const KEY = 'brew-frame';

const numberOf = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
/** What was kept or pasted; whatever is not known is left out. */
export function readSetup(text: string | null): Setup {
    const from = (() => { try { return JSON.parse(text || '{}') as Partial<Setup> | null; } catch { return undefined; } })() ?? {};
    const only = (ids: unknown, known: string[], other: string[]) => (Array.isArray(ids) ? [...new Set<string>(ids)].filter((id) => known.includes(id)) : [...other]);
    const oneOf = <T extends string>(value: unknown, all: T[], other: T) => (all.includes(value as T) ? value as T : other);
    return {
        place: oneOf<Place>(from.place, ['left', 'top', 'right', 'bottom', 'free'], START.place),
        x: Number(from.x) || START.x, y: Number(from.y) || START.y,
        isFlat: from.isFlat ?? START.isFlat, isNamed: from.isNamed ?? START.isNamed,
        panels: oneOf<Side>(from.panels, ['left', 'top', 'right'], START.panels),
        toolsX: numberOf(from.toolsX), pointsX: numberOf(from.pointsX),
        tools: only(from.tools, TOOL_IDS, START.tools), menu: only(from.menu, MENU_IDS, START.menu),
    };
}
function kept() {
    try { return localStorage.getItem(KEY); } catch { return null; }
}
export const bar = $state<Setup>(readSetup(kept()));
export const isOwn = () => lab('own-bar');
export function arrange(next: Partial<Setup>) {
    Object.assign(bar, next);
    try { localStorage.setItem(KEY, JSON.stringify(bar)); } catch { /* storage off: until the page is closed */ }
}
export type Room = { /** The bar. */ width: number; /** Taken at its ends: the menu, the backpack. */ start: number; end: number; tools: number; points: number };
/** Where the two groups begin in the bar: where they were put, as near to it as there is room, never one on the other. */
export function placeGroups({ width, start, end, tools, points }: Room, toolsX?: number, pointsX?: number) {
    const gap = tools && points ? 28 : 0, middle = width / 2;
    const a = middle + (toolsX ?? (points ? -.258 * width : 0)), b = middle + (pointsX ?? 0);
    const isToolsFirst = a <= b, [first, second] = isToolsFirst ? [tools, points] : [points, tools], [one, two] = isToolsFirst ? [a, b] : [b, a];
    const within = (n: number, least: number, most: number) => Math.max(least, Math.min(n, most));
    const left = within(one - first / 2, start, width - end - second - gap - first), right = within(two - second / 2, left + first + gap, width - end - second);
    return isToolsFirst ? { tools: left, points: right } : { tools: right, points: left };
}
export const startAgain = () => arrange(readSetup(null));
