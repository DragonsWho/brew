// The colors of a skin as one row: each that is used, and changing one everywhere at once.
import type { Skin } from './skin';

const KEYS = new Set(['color', 'second', 'third', 'edgeColor', 'colors']);
function walk(node: unknown, visit: (color: string) => string) {
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
        if (KEYS.has(key)) (node as Record<string, unknown>)[key] = Array.isArray(value) ? value.map((x: string) => visit(x)) : typeof value === 'string' ? visit(value) : value;
        else walk(value, visit);
    }
}
/** The most used first. */
export function colorsOf(skin: Skin): string[] {
    const count = new Map<string, number>();
    walk(structuredClone([skin.pieces, skin.variants, skin.strips]), (color) => { count.set(color, (count.get(color) ?? 0) + 1); return color; });
    return [...count].sort((a, b) => b[1] - a[1]).map(([color]) => color);
}
export function recolor(skin: Skin, from: string, to: string): Skin {
    const next = structuredClone(skin);
    walk([next.pieces, next.variants, next.strips], (color) => (color === from ? to : color));
    return next;
}
