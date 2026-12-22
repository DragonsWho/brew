// @vitest-environment happy-dom
// The palette tool never makes what cannot be read, and says so about what the author makes.
import { beforeEach, expect, it } from 'vitest';
import { app, makeDefaultApp } from '$core/store/state/app.svelte';
import { lookTask, readLook } from '$lib/store/editor/agent';
import { contrast, hexFrom, lchOf } from '$lib/store/editor/color';
import { HARMONIES, makePalette, paletteStyle, problems, readPalette, ROLES, type Palette } from '$lib/store/editor/palette';
import { LOOKS, styleOf } from '$lib/creator/lab/looks';

beforeEach(() => { Object.assign(app, makeDefaultApp()); });
const MAINS = ['#ff0000', '#ffff00', '#00ff00', '#0000ff', '#ff00ff', '#2f6fed', '#c98a1b', '#808080', '#000000', '#ffffff', '#5b3a05', '#ffd0df'];

it('there and back', () => {
    for (const hex of MAINS) expect(hexFrom(lchOf(hex))).toBe(hex);
});
it('every palette can be read, in every field', () => {
    const bad: string[] = [];
    for (const main of MAINS) for (const { name, turns } of HARMONIES) for (const isDark of [true, false]) for (const rich of [0, .5, 1]) for (const hasHead of [true, false]) {
        const p = makePalette(main, turns, isDark, rich), s = { ...app.styling, ...paletteStyle(p, { ...app.styling, rowBgColorIsOn: hasHead }) } as Record<string, string>;
        const where = `${main} ${name} ${isDark ? 'dark' : 'light'} ${rich}`;
        for (const { text } of problems(p)) bad.push(`${where}: ${text}`);
        for (const [text, back] of [['objectTextColor', 'objectBgColor'], ['objectTitleColor', 'objectBgColor'], ['scoreTextColor', 'objectBgColor'], ['selFilterCTextColor', 'selFilterBgColor'], ['selFilterCTitleColor', 'selFilterBgColor'],
            ['rowTextColor', hasHead ? 'rowBgColor' : 'backgroundColor'], ['rowTitleColor', hasHead ? 'rowBgColor' : 'backgroundColor'], ['barTextColor', 'barBackgroundColor'], ['barPointPos', 'barBackgroundColor'], ['barPointNeg', 'barBackgroundColor']]) {
            if (contrast(s[text], s[back]) < 4.4) bad.push(`${where}: ${text} ${s[text]} on ${s[back]}`);
        }
    }
    expect(bad.slice(0, 12)).toEqual([]);
});
it('the game holds the palette', () => {
    const p = makePalette('#c98a1b', [120, 240], true);
    Object.assign(app.styling, paletteStyle(p, app.styling));
    expect(readPalette(app.styling)).toEqual(p);
    expect(Object.keys(paletteStyle(p, app.styling)).filter((key) => !(key in makeDefaultApp().styling))).toEqual([]);
});
it('warns, and its fixes help', () => {
    const base = makePalette('#2f6fed', [], false);
    const wrong: Partial<Palette>[] = [{ card: '#2e7d32', text: '#388e3c' }, { card: '#ea3323', page: '#3366e6' }, { taken: base.card }, { page: '#00ff00' }, { card: '#3366e6', title: '#1b2a6b' }];
    for (const change of wrong) {
        let p = { ...base, ...change };
        expect(problems(p).length).toBeGreaterThan(0);
        for (let n = 0; n < 6 && problems(p).length; n++) p = { ...p, ...problems(p)[0].fix };
        expect(problems(p)).toEqual([]);
    }
    for (const look of LOOKS) expect([look.name, problems(readPalette(styleOf(look) as never)).filter((x) => /read/.test(x.text))]).toEqual([look.name, []]);
});
it('reads the answer of an AI, whatever is around it', () => {
    expect(readLook('Sure! Here you go:\n```json\n{"palette":{"page":"#ABC","card":"#102030","mood":"x"},"fonts":{"title":"IM Fell English SC"},"corners":12}\n```\nEnjoy')).toEqual({ palette: { page: '#aabbcc', card: '#102030' }, fonts: { title: 'IM Fell English SC' }, corners: 12 });
    for (const answer of ['no', '{"palette":{"page":"red; }"}}', '{"fonts":{"title":"x\'</style>"}}', '{"corners":"many"}', '{}']) expect(() => readLook(answer)).toThrow();
    const task = lookTask('noir');
    expect(task).toContain('noir');
    for (const role of ROLES) expect(task).toContain(role);
    expect(readLook(task.slice(task.indexOf('The look now'), task.indexOf('Answer with'))).palette).toEqual(readPalette(app.styling));
});
