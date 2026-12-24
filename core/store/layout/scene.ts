// A scene: pictures in layers, in place of the picture of a card, behind a row or behind the whole page. A layer shows one of several
// pictures by what the player has taken: another room, another face. Weather over it, a shift between the layers while the page scrolls.
// Ours, not ICC's: a viewer of ICC Plus 2 shows the card or the row without it (`choice.scene`, `row.scene`, `app.scene`).
import { app } from '../state/app.svelte';
import { checkRequirements } from '../engine/requirements';
import type { Requireds } from '../types';

export const SWAYS = ['none', 'float', 'sway', 'breathe', 'drift', 'swing', 'tremble', 'flicker', 'pulse', 'spin', 'own'] as const;
export const WEATHERS = ['snow', 'rain', 'petals', 'leaves', 'sparks', 'fireflies', 'bubbles', 'stars', 'fog'] as const;
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'soft-light', 'color-dodge', 'luminosity'] as const;
export const ENTERS = ['fade', 'left', 'right', 'up', 'grow', 'flash'] as const;

export type Picture = { id: string; name: string; image: string };
/** One picture of a layer; `picture` is an id in `app.pictures`. */
export type Variant = { picture: string; requireds: Requireds[] };
export type Layer = {
    name: string;
    /** The last one whose requirements are met is seen. None: the layer is empty. */
    pictures: Variant[];
    /** Its middle, percent of the scene. */
    x: number; y: number;
    /** Percent of the width of the scene. */
    w: number;
    /** Fills the whole scene, whatever its size. */
    isCover?: boolean;
    /** How it comes and goes; `flash`: seen for a moment, each time another picture is on. One picture always fades into the next. */
    enter?: (typeof ENTERS)[number];
    /** Seconds for that; 0: at once. */
    time?: number;
    /** How far it shifts while the page scrolls: less than 0 is far away, more is near. */
    depth?: number;
    /** How it moves while it is there; `own`: the steps in `motion`. */
    sway?: (typeof SWAYS)[number];
    /** Times as fast, times as far. */
    pace?: number; reach?: number;
    motion?: string;
    /** Percent. */
    opacity?: number;
    blend?: (typeof BLENDS)[number];
    /** Over the cards; clicks go through it. */
    isFront?: boolean;
    isFlipped?: boolean;
};
export type Weather = { kind: (typeof WEATHERS)[number]; color?: string; /** 1 to 3 */ amount?: number; speed?: number; isFront?: boolean };
export type Scene = {
    /** Percent of the width: the height in a card, the least height of a row. */
    height?: number;
    layers: Layer[]; weather?: Weather[];
    /** Darkens the scene under the words, percent. */
    shade?: number;
    /** Pixels stay sharp. */
    isPixel?: boolean;
};
export const TIME = .5;
export const CARD_HEIGHT = 56;
export const imageOf = (id: string) => app.pictures?.find((one) => one.id === id)?.image ?? '';
/** Which picture of a layer is there now; -1: none. */
export const shownIn = (layer: Layer) => layer.pictures.findLastIndex((one) => checkRequirements(one.requireds));
export const isAlive = (scene?: Scene) => !!scene && !!(scene.layers.length || scene.weather?.length);

/** One tile of weather, px, and the way it goes in a round: whole tiles, so the round has no end to see. */
type Tile = { size: number; svg: string; by: [number, number]; seconds: number; opacity?: number; isTwinkling?: boolean; isSwaying?: boolean };
const COLORS: Record<Weather['kind'], string> = { snow: '#ffffff', rain: '#a9c3dd', petals: '#ffb7d0', leaves: '#c9793a', sparks: '#ffb04a', fireflies: '#e6ff8a', bubbles: '#cfefff', stars: '#ffffff', fog: '#ffffff' };
export const colorOf = (weather: Weather) => weather.color ?? COLORS[weather.kind];

function dice(seed: number) {
    let n = seed * 2654435761 % 4294967296;
    return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
}
const f = (n: number) => +n.toFixed(1);
export function tiles(weather: Weather): Tile[] {
    const { kind, amount = 2, speed = 1 } = weather, color = colorOf(weather);
    const make = (seed: number, size: number, count: number, draw: (x: number, y: number, roll: () => number) => string, rest: Omit<Tile, 'size' | 'svg'>): Tile => {
        const roll = dice(seed), marks = Array.from({ length: Math.round(count * (amount / 2) ** 1.4) }, () => draw(20 + roll() * (size - 40), 20 + roll() * (size - 40), roll)).join('');
        return { ...rest, seconds: rest.seconds / speed, size, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${marks}</svg>` };
    };
    const dot = (least: number, more: number) => (x: number, y: number, roll: () => number) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(least + roll() * more)}" fill="${color}" opacity="${f(.4 + roll() * .6)}"/>`;
    const glow = (r: number) => (x: number, y: number, roll: () => number) => { const n = r * (.6 + roll() * .8); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(n * 3)}" fill="${color}" opacity=".12"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(n * 1.8)}" fill="${color}" opacity=".25"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(n)}" fill="${color}"/>`; };
    const shape = (d: string, size: number) => (x: number, y: number, roll: () => number) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${Math.round(roll() * 360)}) scale(${f(size * (.7 + roll() * .7))} ${f(size * (.4 + roll() * .9))})" d="${d}" fill="${color}" opacity="${f(.6 + roll() * .4)}"/>`;
    const PETAL = 'M0 -6C4 -4 5 2 0 6C-5 2 -4 -4 0 -6Z', LEAF = 'M0 -8C6 -4 6 3 1 7L1 10H-1L-1 7C-6 3 -6 -4 0 -8Z';
    switch (kind) {
        case 'snow': return [make(1, 420, 34, dot(.8, 1.2), { by: [0, 1], seconds: 26, opacity: .7, isSwaying: true }), make(2, 560, 22, dot(1.8, 2.4), { by: [0, 1], seconds: 17, isSwaying: true })];
        case 'rain': { const drop = (long: number) => (x: number, y: number) => `<path d="M${f(x)} ${f(y)}l${f(-long / 5)} ${long}" stroke="${color}" stroke-width="1.300" stroke-linecap="round"/>`; return [make(3, 300, 26, drop(12), { by: [0, 1], seconds: .9, opacity: .35 }), make(4, 420, 20, drop(24), { by: [0, 1], seconds: .7, opacity: .55 })]; }
        case 'petals': return [make(5, 520, 14, shape(PETAL, .8), { by: [1, 1], seconds: 30, opacity: .75, isSwaying: true }), make(6, 680, 11, shape(PETAL, 1.4), { by: [1, 1], seconds: 22, isSwaying: true })];
        case 'leaves': return [make(7, 640, 9, shape(LEAF, 1), { by: [-1, 1], seconds: 28, opacity: .8, isSwaying: true }), make(8, 820, 7, shape(LEAF, 1.7), { by: [-1, 1], seconds: 20, isSwaying: true })];
        case 'sparks': return [make(9, 420, 18, glow(1), { by: [0, -1], seconds: 15, opacity: .7, isSwaying: true }), make(10, 560, 13, glow(1.7), { by: [0, -1], seconds: 10, isSwaying: true })];
        case 'fireflies': return [make(11, 520, 9, glow(1.8), { by: [1, -1], seconds: 70, isTwinkling: true, isSwaying: true }), make(12, 700, 9, glow(2.4), { by: [-1, -1], seconds: 90, isTwinkling: true, isSwaying: true })];
        case 'bubbles': { const ring = (r: number) => (x: number, y: number, roll: () => number) => { const n = r * (.4 + roll()); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(n)}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width="1"/><circle cx="${f(x - n * .35)}" cy="${f(y - n * .35)}" r="${f(n * .18)}" fill="#fff"/>`; }; return [make(13, 480, 14, ring(5), { by: [0, -1], seconds: 26, opacity: .7, isSwaying: true }), make(14, 640, 9, ring(12), { by: [0, -1], seconds: 18, isSwaying: true })]; }
        case 'stars': return [make(15, 460, 50, dot(.4, .9), { by: [0, 0], seconds: 6, isTwinkling: true }), make(16, 620, 26, dot(.8, 1.3), { by: [0, 0], seconds: 4.5, isTwinkling: true })];
        case 'fog': { const puff = (x: number, y: number, roll: () => number) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(180 + roll() * 160)}" ry="${f(50 + roll() * 60)}" fill="url(#g)"/>`; return [21, 22].map((seed, i) => { const tile = make(seed, 1200, 7, (x, y, roll) => { const one = puff(x, y, roll); return x < 340 ? one + puff(x + 1200, y, () => .5) : one; }, { by: [i ? -1 : 1, 0], seconds: i ? 80 : 120, opacity: .5 }); return { ...tile, svg: tile.svg.replace(/(<svg[^>]*>)/, `$1<defs><radialGradient id="g"><stop offset="0" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>`) }; }); }
    }
}
export const tileUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
