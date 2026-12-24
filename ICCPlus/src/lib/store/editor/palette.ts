// The colors of a whole game as eight roles. A main color and a harmony give a palette; the rest of ICC's color fields follow
// from the roles. What cannot be read, or hurts, is told in words, with a way out.
import { isPicture } from '$lib/creator/lab/looks';
import { app } from '$core/store/state/app.svelte';
import type { App, Styling } from '$core/store/types';
import { contrast, hexFrom, hexOf, lchOf, readable, type Lch } from './color';
import { paintOver } from './paint.svelte';

export const ROLES = ['page', 'card', 'title', 'text', 'accent', 'border', 'taken', 'bar'] as const;
export type Role = (typeof ROLES)[number];
export type Palette = Record<Role, string> & { /** The titles of the rows, where they are not those of the cards: light cards on a dark page. */ rowTitle?: string };
export const ROLE_NAMES: Record<Role, string> = { page: 'Page', card: 'Cards', title: 'Titles', text: 'Text', accent: 'Prices', border: 'Borders', taken: 'Taken', bar: 'Bar' };
/** What stands on a color, and what a color stands on. */
export const ON: Partial<Record<Role, Role[]>> = { card: ['title', 'text', 'accent'] };
export const BEHIND: Partial<Record<Role, Role>> = { title: 'card', text: 'card', accent: 'card' };

/** Hues beside the main one, by the color wheel. */
export const HARMONIES: { name: string; hint: string; turns: number[] }[] = [
    { name: 'One', hint: 'One color, light and dark: calm, never wrong', turns: [] },
    { name: 'Near', hint: 'Neighbours on the wheel: soft and natural', turns: [32, -32] },
    { name: 'Opposite', hint: 'Two that set each other off', turns: [180] },
    { name: 'Split', hint: 'One against two neighbours of its opposite: contrast, but softer', turns: [150, 210] },
    { name: 'Three', hint: 'Three at equal distance: lively, for play', turns: [120, 240] },
    { name: 'Four', hint: 'Two pairs of opposites: rich; let one of them lead', turns: [90, 180, 270] },
];

type Tone = [l: number, c: number];
type Tones = { page: Tone; card: Tone; taken: Tone; bar: Tone };
/** How loud the colors are: lightness and strength of the large areas, on a light and on a dark page. */
export const MOODS: { name: string; hint: string; light: Tones; dark: Tones }[] = [
    { name: 'Soft', hint: 'Pastel: a breath of color, much air',
        light: { page: [.945, .035], card: [.975, .025], taken: [.87, .09], bar: [.34, .08] }, dark: { page: [.19, .03], card: [.265, .045], taken: [.42, .1], bar: [.14, .03] } },
    { name: 'Muted', hint: 'Middle tones, like old paper or stone: neither white nor black',
        light: { page: [.8, .035], card: [.89, .035], taken: [.7, .075], bar: [.4, .05] }, dark: { page: [.32, .03], card: [.4, .035], taken: [.54, .07], bar: [.24, .03] } },
    { name: 'Rich', hint: 'Page and cards clearly have their color',
        light: { page: [.87, .075], card: [.94, .05], taken: [.77, .13], bar: [.38, .11] }, dark: { page: [.26, .075], card: [.35, .085], taken: [.5, .14], bar: [.18, .06] } },
    { name: 'Vivid', hint: 'Loud and playful: strong color everywhere',
        light: { page: [.78, .125], card: [.91, .085], taken: [.66, .17], bar: [.42, .15] }, dark: { page: [.33, .125], card: [.43, .12], taken: [.6, .17], bar: [.24, .1] } },
    { name: 'Contrast', hint: 'Dark cards on a light page, light cards on a dark one: every card jumps out',
        light: { page: [.95, .03], card: [.33, .09], taken: [.52, .15], bar: [.25, .07] }, dark: { page: [.17, .04], card: [.9, .06], taken: [.75, .14], bar: [.12, .03] } },
];

export type Recipe = NonNullable<App['editorPalette']>;
/** The hues of the palette, the main one first. */
export const huesOf = ({ main, turns }: Pick<Recipe, 'main' | 'turns'>) => [0, ...turns].map((turn) => (lchOf(main)[2] + turn + 720) % 360);

export function makePalette({ main, turns, mood, isDark, strength, order }: Omit<Recipe, 'kept'>): Palette {
    const [l, c] = lchOf(main), hues = huesOf({ main, turns });
    const soft = Math.min(1, c / .12) * strength; // a grey main color gives a grey game
    // Who gets which hue: the page the main one, the cards the next, what is taken the one after. `order` deals them anew.
    const hue = (i: number) => hues[(i + order) % hues.length];
    const tones = (MOODS.find((x) => x.name === mood) ?? MOODS[0])[isDark ? 'dark' : 'light'];
    const tone = ([L, C]: Tone, h: number) => hexFrom([L, C * soft, h]);
    const page = tone(tones.page, hue(0)), card = tone(tones.card, hue(1)), bar = tone(tones.bar, hue(0));
    const taken = tone(tones.taken, hues.length > 2 ? hue(2) : hue(hues.length > 1 ? 0 : 1));
    const isDarkCard = tones.card[0] < .6;
    const on = (L: number, C: number, h: number, least: number) => readable(hexFrom([L, C * Math.min(1, soft), h]), [card], least);
    return {
        page, card, taken, bar,
        title: on(isDarkCard ? .9 : .34, .09, hue(0), 5), text: on(isDarkCard ? .93 : .27, .02, hue(1), 6),
        accent: readable(hexFrom([isDarkCard ? Math.max(l, .72) : Math.min(l, .5), c, hues[0]]), [card], 4.5),
        border: hexFrom([isDarkCard ? Math.min(.75, tones.card[0] + .22) : tones.card[0] - .22, Math.min(.16, .11 * soft), hue(0)]),
    };
}
/** The palette with colors set by hand; the texts that were not follow a new color of the cards, so they can be read. */
export function withKept(made: Palette, kept: Partial<Palette>): Palette {
    const p = { ...made, ...kept };
    for (const [role, least] of [['title', 5], ['text', 6], ['accent', 4.5]] as const) if (!kept[role]) p[role] = readable(p[role], [p.card], least);
    return p;
}
export const isDarkColor = (hex: string) => lchOf(hex)[0] < .6;

export function readPalette(s: Styling): Palette {
    const hex = (color?: string) => hexOf(color)[0].toLowerCase();
    const page = hex(s.backgroundColor);
    const p: Palette = {
        page, card: s.objectBgColorIsOn ? hex(s.objectBgColor) : page, title: hex(s.objectTitleColor), text: hex(s.objectTextColor),
        accent: hex(s.scoreTextColor), border: hex(s.objectBorderColor), taken: hex(s.selFilterBgColor), bar: hex(s.barBackgroundColor),
    };
    const own = s.rowTitleColor && hex(s.rowTitleColor);
    return own && own !== readable(p.title, [headOf(p, s)], 5) ? { ...p, rowTitle: own } : p;
}
export const mix = (a: string, b: string, share: number): string => {
    const [x, y]: Lch[] = [lchOf(a), lchOf(b)];
    return hexFrom([x[0] + (y[0] - x[0]) * share, x[1] + (y[1] - x[1]) * share, x[1] < .015 ? y[2] : x[2]]);
};
/** What the titles of the rows stand on. */
export const headOf = (p: Palette, s: Styling) => (s.rowBgColorIsOn ? isDarkColor(p.page) ? mix(p.card, p.accent, .25) : p.bar : p.page);

/** All color fields of the project. Fonts, shapes, widths and the author's pictures stay. */
export function paletteStyle(p: Palette, s: Styling): Record<string, unknown> {
    const head = headOf(p, s);
    const onTaken = readable(p.title, [p.taken], 5), textOnTaken = readable(p.text, [p.taken], 5), onBar = readable(isDarkColor(p.bar) ? '#f4f4f4' : p.text, [p.bar], 5);
    return {
        backgroundColor: p.page, ...(isPicture(s.backgroundImage) ? {} : { backgroundImage: '' }),
        rowBgColor: head, rowGradientIsOn: false, rowBorderColor: p.border, rowTitleColor: readable(p.rowTitle ?? p.title, [head], 5), rowTextColor: readable(p.text, [head], 5),
        objectBgColorIsOn: true, objectBgColor: p.card, objectGradientIsOn: false, objectBorderColor: p.border,
        objectTitleColor: p.title, objectTextColor: p.text, scoreTextColor: p.accent, addonTitleColor: p.title, addonTextColor: p.text,
        ...(s.addonBgColorIsOn ? { addonBgColor: mix(p.card, p.page, .5) } : {}), addonBorderColor: mix(p.card, p.border, .6), addonGradientIsOn: false,
        selBgColorIsOn: true, selFilterBgColor: p.taken, selBorderColorIsOn: true, selFilterBorderColor: mix(p.border, onTaken, .5),
        selCTitleColorIsOn: true, selFilterCTitleColor: onTaken, selCTextColorIsOn: true, selFilterCTextColor: textOnTaken, selATitleColorIsOn: true, selFilterATitleColor: onTaken,
        selATextColorIsOn: true, selFilterATextColor: textOnTaken, selScoreTextColorIsOn: true, selFilterSTextColor: onTaken,
        barBackgroundColor: p.bar, barTextColor: onBar, barIconColor: readable(p.accent, [p.bar], 4.5), barPointPos: readable(p.accent, [p.bar], 4.5), barPointNeg: readable(isDarkColor(p.bar) ? '#ff8a8a' : '#c2283a', [p.bar], 4.5),
    };
}

export type Problem = { text: string; fix: Partial<Palette> };
export function problems(p: Palette): Problem[] {
    const found: Problem[] = [];
    const read = (role: Role, on: Role, what: string, least: number) => {
        if (contrast(p[role], p[on]) < least) found.push({ text: `${what} ${contrast(p[role], p[on]) < 2 ? 'almost cannot be read' : 'is hard to read'}`, fix: { [role]: readable(p[role], role === 'accent' ? [p[on]] : [p.card], least + .5) } });
    };
    read('text', 'card', 'Text on a card', 4.5);
    read('title', 'card', 'A title on a card', 3);
    read('accent', 'card', 'A price on a card', 3);
    // Two strong colors of one lightness and far hues flicker at their edge.
    const fights = (a: Role, b: Role, what: string) => {
        const [x, y] = [lchOf(p[a]), lchOf(p[b])], turn = Math.abs((x[2] - y[2] + 540) % 360 - 180);
        if (Math.min(x[1], y[1]) > .13 && Math.abs(x[0] - y[0]) < .17 && turn > 70) found.push({ text: what, fix: { [b]: hexFrom([y[0] > .6 ? Math.min(.95, y[0] + .15) : Math.max(.2, y[0] - .2), y[1] * .45, y[2]]) } });
    };
    fights('page', 'card', 'Page and cards are both loud and fight each other');
    fights('card', 'taken', 'A taken card and a usual one flicker side by side');
    for (const role of ['page', 'card'] as const) {
        const [l, c, h] = lchOf(p[role]);
        if (c > .17 && !found.some((x) => x.fix[role])) found.push({ text: `${ROLE_NAMES[role]}: so strong a color on a large area tires the eyes`, fix: { [role]: hexFrom([l, .08, h]) } });
    }
    const [l1, c1, h1] = lchOf(p.card), [l2, c2, h2] = lchOf(p.taken);
    const far = Math.hypot(l1 - l2, c1 * Math.cos(h1 * Math.PI / 180) - c2 * Math.cos(h2 * Math.PI / 180), c1 * Math.sin(h1 * Math.PI / 180) - c2 * Math.sin(h2 * Math.PI / 180));
    if (far < .07) found.push({ text: 'A taken card looks almost like a usual one', fix: { taken: hexFrom([l1 < .6 ? l1 + .18 : l1 - .13, Math.max(c1, .09), lchOf(p.accent)[2]]) } });
    return found;
}

/** The recipe of this game; for a game that has none, or whose colors came from elsewhere, a guess from its colors. */
export function recipe(): Recipe {
    if (app.editorPalette) return app.editorPalette;
    const now = readPalette(app.styling);
    const loudest = [now.accent, now.card, now.page, now.taken, now.title].toSorted((a, b) => lchOf(b)[1] - lchOf(a)[1])[0];
    const isDark = isDarkColor(now.page);
    const mood = isDark !== isDarkColor(now.card) ? 'Contrast' : lchOf(now.page)[1] > .1 ? 'Vivid' : lchOf(now.page)[1] > .055 ? 'Rich' : 'Soft';
    return { main: lchOf(loudest)[1] < .04 ? hexFrom([.62, .14, 265]) : loudest, turns: [], mood, isDark, strength: 1, order: 0, kept: {} };
}
/** The game in these colors; how they were made is kept with it. */
export function wearPalette(next: Palette, how?: Recipe) {
    paintOver('all', {}, paletteStyle(next, app.styling));
    if (how) app.editorPalette = how;
}
