// The colors of a whole game as seven roles. A main color and a harmony give a palette; the rest of ICC's color fields follow
// from the roles. What cannot be read, or hurts, is told in words, with a way out.
import { isPicture } from '$lib/creator/lab/looks';
import type { Styling } from '$core/store/types';
import { contrast, hexFrom, hexOf, lchOf, readable, type Lch } from './color';

export const ROLES = ['page', 'card', 'title', 'text', 'accent', 'taken', 'bar'] as const;
export type Role = (typeof ROLES)[number];
export type Palette = Record<Role, string>;
export const ROLE_NAMES: Record<Role, string> = { page: 'Page', card: 'Cards', title: 'Titles', text: 'Text', accent: 'Accent', taken: 'Taken', bar: 'Bar' };

/** Hues beside the main one, by the color wheel. */
export const HARMONIES: { name: string; hint: string; turns: number[] }[] = [
    { name: 'One', hint: 'One color, light and dark: calm, never wrong', turns: [] },
    { name: 'Near', hint: 'Neighbours on the wheel: soft and natural', turns: [32, -32] },
    { name: 'Opposite', hint: 'Two that set each other off: what is taken stands out', turns: [180] },
    { name: 'Split', hint: 'One against two neighbours of its opposite: contrast, but softer', turns: [150, 210] },
    { name: 'Three', hint: 'Three at equal distance: lively, for play', turns: [120, 240] },
    { name: 'Four', hint: 'Two pairs of opposites: rich; let one of them lead', turns: [90, 180, 270] },
];

/** `rich`: how much color page and cards have, 0 … 1. */
export function makePalette(main: string, turns: number[], isDark: boolean, rich = .5): Palette {
    const [l, c, h] = lchOf(main);
    const hue = (i: number) => h + (turns.length ? turns[i % turns.length] : 0);
    const soft = Math.min(c, .16) / .16; // a grey main color gives a grey page
    const at = (L: number, C: number, H: number) => hexFrom([L, C, H]);
    const page = isDark ? at(.17, .06 * rich * soft, h) : at(.955, .035 * rich * soft, h);
    const card = isDark ? at(.25, .09 * rich * soft, h) : at(.99, .012 * rich * soft, h);
    // The second hue is for what is taken, the first or third for the titles.
    const taken = isDark ? at(.42, .05 + .08 * soft, hue(turns.length > 1 ? 1 : 0)) : at(.87, .04 + .07 * soft, hue(turns.length > 1 ? 1 : 0));
    const title = isDark ? at(.88, .09 * soft, turns.length > 1 ? hue(0) : h) : at(.36, .11 * soft, turns.length > 1 ? hue(0) : h);
    const text = isDark ? at(.9, .015 * soft, h) : at(.28, .025 * soft, h);
    const accent = isDark ? hexFrom([Math.max(l, .58), c, h]) : hexFrom([Math.min(l, .66), c, h]);
    const bar = isDark ? at(.13, .05 * rich * soft, h) : at(.32, .09 * soft, turns.length > 2 ? hue(2) : h);
    return { page, card, title: readable(title, [card, page], 5), text: readable(text, [card, page], 7), accent, taken, bar };
}
export const isDarkColor = (hex: string) => lchOf(hex)[0] < .6;

export function readPalette(s: Styling): Palette {
    const hex = (color?: string) => hexOf(color)[0].toLowerCase();
    const page = hex(s.backgroundColor);
    return {
        page, card: s.objectBgColorIsOn ? hex(s.objectBgColor) : page, title: hex(s.objectTitleColor), text: hex(s.objectTextColor),
        accent: hex(s.selBorderColorIsOn ? s.selFilterBorderColor : s.objectBorderIsOn ? s.objectBorderColor : s.scoreTextColor), taken: hex(s.selFilterBgColor), bar: hex(s.barBackgroundColor),
    };
}

/** All color fields of the project. Fonts, shapes, widths and the author's pictures stay. */
export function paletteStyle(p: Palette, s: Styling): Record<string, unknown> {
    const isDark = isDarkColor(p.page);
    const mix = (a: string, b: string, share: number): string => {
        const [x, y]: Lch[] = [lchOf(a), lchOf(b)];
        return hexFrom([x[0] + (y[0] - x[0]) * share, x[1] + (y[1] - x[1]) * share, x[1] < .015 ? y[2] : x[2]]);
    };
    const head = s.rowBgColorIsOn ? isDark ? mix(p.card, p.accent, .25) : p.bar : p.page;
    const onTaken = readable(p.title, [p.taken], 5), textOnTaken = readable(p.text, [p.taken], 5), onBar = readable(isDarkColor(p.bar) ? '#f4f4f4' : p.text, [p.bar], 5);
    return {
        backgroundColor: p.page, ...(isPicture(s.backgroundImage) ? {} : { backgroundImage: '' }),
        rowBgColor: head, rowGradientIsOn: false, rowBorderColor: p.accent, rowTitleColor: readable(p.title, [head], 5), rowTextColor: readable(p.text, [head], 5),
        objectBgColorIsOn: true, objectBgColor: p.card, objectGradientIsOn: false, objectBorderColor: mix(p.card, p.accent, .55),
        objectTitleColor: p.title, objectTextColor: p.text, scoreTextColor: readable(p.accent, [p.card], 4.5), addonTitleColor: p.title, addonTextColor: p.text,
        ...(s.addonBgColorIsOn ? { addonBgColor: mix(p.card, p.page, .5) } : {}), addonBorderColor: mix(p.card, p.accent, .4), addonGradientIsOn: false,
        selBgColorIsOn: true, selFilterBgColor: p.taken, selBorderColorIsOn: true, selFilterBorderColor: p.accent,
        selCTitleColorIsOn: true, selFilterCTitleColor: onTaken, selCTextColorIsOn: true, selFilterCTextColor: textOnTaken, selATitleColorIsOn: true, selFilterATitleColor: onTaken,
        selATextColorIsOn: true, selFilterATextColor: textOnTaken, selScoreTextColorIsOn: true, selFilterSTextColor: onTaken,
        barBackgroundColor: p.bar, barTextColor: onBar, barIconColor: onBar, barPointPos: readable(p.accent, [p.bar], 4.5), barPointNeg: readable(isDarkColor(p.bar) ? '#ff8a8a' : '#c2283a', [p.bar], 4.5),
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
