// @vitest-environment happy-dom
// The palette tool never makes what cannot be read, and says so about what the author makes.
import { beforeEach, expect, it } from 'vitest';
import { app, makeDefaultApp } from '$core/store/state/app.svelte';
import { againTask, lookTask, readLook } from '$lib/store/editor/agent';
import { contrast, hexFrom, lchOf } from '$lib/store/editor/color';
import { HARMONIES, makePalette, MOODS, paletteStyle, problems, readPalette, ROLES, withKept, type Palette } from '$lib/store/editor/palette';
import { LOOKS, styleOf } from '$lib/creator/lab/looks';

beforeEach(() => {
    Object.assign(app, makeDefaultApp());
    app.styling.objectBorderColor = '#ff0000'; // names of colors need a canvas
});
const MAINS = ['#ff0000', '#ffff00', '#00ff00', '#0000ff', '#ff00ff', '#2f6fed', '#c98a1b', '#808080', '#000000', '#ffffff', '#5b3a05', '#ffd0df'];

it('there and back', () => {
    for (const hex of MAINS) expect(hexFrom(lchOf(hex))).toBe(hex);
});
it('every palette can be read, in every field', () => {
    const bad: string[] = [], plain = structuredClone({ ...app.styling }) as typeof app.styling;
    for (const main of MAINS) for (const { name, turns } of HARMONIES) for (const { name: mood } of MOODS) for (const isDark of [true, false]) for (const strength of [0, 1, 1.6]) for (const order of turns.length > 1 ? [0, 2] : [0]) for (const hasHead of [true, false]) {
        const p = makePalette({ main, turns, mood, isDark, strength, order }), s = { ...plain, ...paletteStyle(p, { ...plain, rowBgColorIsOn: hasHead }) } as Record<string, string>;
        const where = `${main} ${name} ${mood} ${isDark ? 'dark' : 'light'} ${strength} ${order}`;
        if (strength < 1.5) for (const { text } of problems(p)) bad.push(`${where}: ${text}`);
        for (const [text, back] of [['objectTextColor', 'objectBgColor'], ['objectTitleColor', 'objectBgColor'], ['scoreTextColor', 'objectBgColor'], ['selFilterCTextColor', 'selFilterBgColor'], ['selFilterCTitleColor', 'selFilterBgColor'],
            ['rowTextColor', hasHead ? 'rowBgColor' : 'backgroundColor'], ['rowTitleColor', hasHead ? 'rowBgColor' : 'backgroundColor'], ['barTextColor', 'barBackgroundColor'], ['barIconColor', 'barBackgroundColor'], ['barPointPos', 'barBackgroundColor'], ['barPointNeg', 'barBackgroundColor']]) {
            if (contrast(s[text], s[back]) < 4.4) bad.push(`${where}: ${text} ${s[text]} on ${s[back]}`);
        }
    }
    expect(bad.slice(0, 12)).toEqual([]);
});
it('the game holds the palette', () => {
    const p = makePalette({ main: '#c98a1b', turns: [120, 240], mood: 'Rich', isDark: true, strength: 1, order: 0 });
    Object.assign(app.styling, paletteStyle(p, app.styling));
    expect(readPalette(app.styling)).toEqual(p);
    expect(Object.keys(paletteStyle(p, app.styling)).filter((key) => !(key in makeDefaultApp().styling))).toEqual([]);
});
it('the titles of the rows may have a color of their own', () => {
    const p = { ...makePalette({ main: '#c98a1b', turns: [], mood: 'Contrast', isDark: true, strength: 1, order: 0 }), rowTitle: '#ffcc66' };
    Object.assign(app.styling, paletteStyle(p, app.styling));
    expect([app.styling.rowTitleColor, app.styling.objectTitleColor]).toEqual(['#ffcc66', p.title]);
    expect(readPalette(app.styling)).toEqual(p);
    expect(contrast(paletteStyle({ ...p, page: '#ffeeaa' }, app.styling).rowTitleColor as string, '#ffeeaa')).toBeGreaterThan(4.4);
});
it('texts follow a color of the cards set by hand, unless they were set too', () => {
    const made = makePalette({ main: '#2f6fed', turns: [180], mood: 'Soft', isDark: false, strength: 1, order: 0 });
    for (const card of ['#000000', '#7a7a7a', '#2e7d32', '#ffe066']) {
        const p = withKept(made, { card });
        expect(Math.min(contrast(p.title, card), contrast(p.text, card), contrast(p.accent, card))).toBeGreaterThan(4.4);
    }
    expect(withKept(made, { card: '#000000', text: '#111111' }).text).toBe('#111111');
});
it('warns, and its fixes help', () => {
    const base = makePalette({ main: '#2f6fed', turns: [], mood: 'Soft', isDark: false, strength: 1, order: 0 });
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
it('takes a skin from the answer: only the parts it names, broken JSON told in words', () => {
    const frame = { svg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300'><path d='M0 0'/></svg>", width: 30 };
    expect(readLook(JSON.stringify({ skin: { frame, divider: null, inside: 9 } }))).toMatchObject({ skin: { frame: { width: 30 }, inside: 9 }, without: ['divider'] });
    expect(readLook(JSON.stringify({ skin: { inside: 9 } })).skin).toEqual({ inside: 9 });
    expect(readLook(JSON.stringify({ skin: { frame } }).replace('<path', '\n<path')).skin!.frame!.svg).toContain('<path'); // a real line break inside a string
    expect(() => readLook('{"skin": {"frame": {"svg": "<svg')).toThrow('No settings');
    expect(() => readLook('{"skin": {"inside": 9,,}}')).toThrow('JSON is broken');
    expect(lookTask('')).toContain('{line}');
    expect(againTask('more thorns', ['frame: broken'])).toMatch(/more thorns[\s\S]*- frame: broken/);
});
