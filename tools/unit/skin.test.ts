// @vitest-environment happy-dom
// Frames and effects of a game (skin.ts): what is written into its CSS, and what is not let in from outside.
import { expect, it } from 'vitest';
import { SKINS } from '$lib/creator/lab/skins';
import { isMoving, paintSvg, SHAPES, skinCss, withSkin, type Skin } from '$lib/store/editor/skin';
import { linesSvg } from '$lib/store/editor/lines';
import { isOn, ornamentsOf, STYLES } from '$lib/store/editor/pieces';
import { readSkin, readSvg } from '$lib/store/editor/skin-read';

const PALETTE = { page: '#0e1424', card: '#18213a', title: '#e9c66b', text: '#c6ccdc', accent: '#e9c66b', border: '#5c4e2a', taken: '#3a3014', bar: '#0a0f1c' };
const box = (content: string, size = 300) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${content}</svg>`;

it.each(SKINS.map((skin) => [skin.name, skin] as const))('%s is whole and small', (_, skin) => {
    const css = skinCss(skin, PALETTE, { margin: 10 });
    expect(css.split('{').length).toBe(css.split('}').length);
    expect(css).not.toMatch(/\{(line2?|glow|card|page|accent)\}/); // every color is filled in
    expect(css).not.toMatch(/undefined|NaN|https?:(?!\/\/www\.w3\.org)/);
    expect(css.length).toBeLessThan(60_000);
    expect(readSkin(structuredClone(skin)).name).toBe(skin.name); // what we make ourselves passes the door for strangers
});

it('the game keeps its own CSS when a skin comes, changes and goes', () => {
    const own = '.choice h3 { color: red }';
    const once = withSkin(own, 'a {}'), twice = withSkin(once, 'b {}');
    expect(once).toContain('a {}');
    expect(once.endsWith(own)).toBe(true);
    expect(twice).not.toContain('a {}');
    expect(withSkin(twice, '')).toBe(own);
    expect(withSkin(own, '')).toBe(own);
});

it('a color in braces follows the state of the card', () => {
    const lines = { usual: '#111111', second: '#222222', hover: '#333333', taken: '#444444', locked: '#555555' };
    expect(paintSvg('<path stroke="{line}" fill="{card}"/>', PALETTE, lines)).toBe('<path stroke="#111111" fill="#18213a"/>');
    expect(paintSvg('<path stroke="{line}" fill="{card}"/>', PALETTE, lines, 'taken')).toBe('<path stroke="#444444" fill="#3a3014"/>');
    expect(paintSvg('{unknown}', PALETTE, lines)).toBe('{unknown}');
});

it('who asked for less motion gets a still picture', () => {
    const skin: Skin = { name: 'x', frame: { width: 30, svg: box('<circle r="5"><animate attributeName="r" values="5;9" dur="1s"/></circle>') } };
    const [still, moving] = skinCss(skin, PALETTE).split('@media (prefers-reduced-motion: no-preference)');
    expect(isMoving(skin.frame!.svg)).toBe(true);
    expect(still).not.toContain('animate');
    expect(moving).toContain('animate');
});

it('an SVG comes in without scripts, links and pictures from outside', () => {
    const svg = readSvg(box('<script>alert(1)</script><g onclick="x()"><image href="https://a.b/c.png"/><use href="#a"/><use href="https://a.b/c.svg#a"/><path id="a" fill="url(#g)" stroke="url(https://a.b/x)"/></g><foreignObject><p>x</p></foreignObject>'), 'frame', true);
    expect(svg).not.toMatch(/script|onclick|<image|a\.b|foreignObject/);
    expect(svg).toContain('#a');
    expect(svg).toContain('url(#g)');
});

it('says in words what is wrong', () => {
    expect(() => readSvg('', 'frame')).toThrow('there is no SVG');
    expect(() => readSvg('<svg xmlns="http://www.w3.org/2000/svg"><path/></svg>', 'frame')).toThrow('viewBox');
    expect(() => readSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"/>', 'frame', true)).toThrow('square');
    expect(() => readSkin({ corner: { shape: 'star' } })).toThrow('not one of round, cut');
    expect(() => readSkin({ ornaments: [{ at: 'middle', svg: box('', 40) }] })).toThrow('ornament 1');
});

it('numbers stay within reason, unknown fields stay out', () => {
    const skin = readSkin({ name: 'A', frame: { svg: box(''), width: 9999, out: -5 }, effects: { glow: 'much' }, script: 'x', lines: { usual: 'red', taken: '#ff0000' } }) as any;
    expect([skin.frame.width, skin.frame.out, skin.effects.glow, skin.script, skin.lines]).toEqual([120, 0, 10, undefined, { taken: '#ff0000' }]);
});

it('lines of a built frame follow the shape of the card', () => {
    const drawn = (shape: string, size = 20) => linesSvg([{ kind: 'line', style: 'solid', at: 4, width: 2, color: 'line' }], { shape: shape as 'cut', size })!.svg;
    expect(new Set(['round', 'cut', 'step', 'scoop', 'ticket'].map((shape) => drawn(shape))).size).toBe(5);
    expect(drawn('cut', 40)).not.toBe(drawn('cut', 10));
    expect(linesSvg([], { shape: 'round', size: 0 })).toBeUndefined();
});

it.each(STYLES)('a line of %s is a whole SVG on every shape', (style) => {
    for (const shape of SHAPES) for (const sides of [undefined, ['top'], ['right', 'bottom']] as const) {
        const { svg } = linesSvg([{ kind: 'line', style, at: -2, width: 14, color: 'line', second: 'card', x: 3, ...(sides ? { sides: [...sides] } : {}) }], { shape, size: 16 })!;
        const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]), used = [...svg.matchAll(/(?:href="|url\()#([^")]+)/g)].map((x) => x[1]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(used.filter((id) => !ids.includes(id))).toEqual([]);
        expect(svg.length).toBeLessThan(25_000);
        expect(svg).not.toMatch(/NaN|undefined/);
        expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
    }
});

it('stickers are mirrored to their corners; a turn moves them, the same way each time', () => {
    const four = ornamentsOf({ kind: 'sticker', art: 'bolt', at: ['top left', 'top right'], size: 20, color: '#ff0000' });
    expect(new Set(four.map((o) => o.svg)).size).toBe(2);
    expect(ornamentsOf({ kind: 'sticker', art: 'bow', at: ['top left'], size: 20, color: '#ff0000' }, 3)[0].at).toBe('bottom right');
    const sprinkle = (twist: number) => ornamentsOf({ kind: 'sprinkle', arts: ['star'], colors: ['line'], count: 9, size: 12, seed: 3 }, twist);
    expect(sprinkle(0)).toHaveLength(9);
    expect(sprinkle(2)).toEqual(sprinkle(2));
    expect(sprinkle(2)).not.toEqual(sprinkle(1));
    expect(new Set([...sprinkle(1), ...sprinkle(2)].map((o) => o.svg)).size).toBeLessThan(8); // other places, the same few drawings
});

it('cards take turns, small and large ones have pieces of their own', () => {
    const line = (color: string, on?: 'small' | 'large') => ({ kind: 'line' as const, style: 'solid' as const, at: 1, width: 2, color, ...(on ? { on } : {}) });
    const css = skinCss({ name: 'x', pieces: [line('#111111'), line('#222222', 'small'), line('#333333', 'large')], variants: [[line('#444444')]], tilt: 2, fills: ['#555555', '#666666'] }, PALETTE);
    expect(css).toContain(':nth-child(7n + 2)');
    expect(css).toMatch(/choice-small[^{]*\{ --lines/);
    expect(css).toMatch(/@container brew[^{]*\{\n[^}]*--lines/);
    expect(css).toMatch(/rotate: 2deg/);
    expect(css).toContain('#666666');
    expect(css.split('{').length).toBe(css.split('}').length);
});

it('pieces from outside pass the same door', () => {
    const { pieces } = readSkin({ pieces: [{ kind: 'sticker', art: 'text:💖', at: 'top', size: 9999, color: '#ff0000', onload: 'x' }, { kind: 'line' }] });
    expect(pieces).toEqual([{ kind: 'sticker', art: 'text:💖', at: ['top'], size: 160, x: 0, y: 0, turn: 0, color: '#ff0000', edge: 0, when: 'always', dance: 'none' }, { kind: 'line', style: 'solid', at: 2, width: 2, color: 'line' }]);
    expect(() => readSkin({ pieces: [{ kind: 'sticker', art: 'https://a.b/c.png' }] })).toThrow('piece 1, art');
    expect(() => readSkin({ pieces: [{ kind: 'sticker', art: 'text:<svg>' }] })).toThrow('piece 1, art');
});

it('a line on some sides has a corner only where two of them meet; it may be moved', () => {
    const line = { kind: 'line' as const, style: 'solid' as const, at: 4, width: 8, color: 'line' }, square = { shape: 'round' as const, size: 0 };
    const count = (sides: ('top' | 'right' | 'bottom' | 'left')[]) => { const { svg } = linesSvg([{ ...line, sides }], square)!; return [svg.match(/<line/g)?.length ?? 0, (svg.match(/<path|<use/g)?.length ?? 0)]; };
    expect([count(['top']), count(['top', 'bottom']), count(['right', 'bottom']), count(['top', 'right', 'bottom', 'left'])]).toEqual([[1, 0], [2, 0], [2, 1], [4, 4]]);
    const shadow = linesSvg([{ ...line, sides: ['right', 'bottom'], x: 8, y: 8 }], square)!;
    expect(shadow.svg).toContain('translate(8 8)');
    expect(shadow.out).toBeGreaterThanOrEqual(8);
});

it('a tab gives the text its room, a fold is drawn without any line', () => {
    expect(skinCss({ name: 'x', corner: { shape: 'tab', size: 16 }, inside: 10, pieces: [] }, PALETTE)).toMatch(/padding-top: calc\(26px/);
    expect(skinCss({ name: 'x', corner: { shape: 'fold', size: 16 }, pieces: [] }, PALETTE)).toMatch(/--l00: url/);
});

it('a piece may be on cards of two sizes', () => {
    const line = (on: unknown) => (readSkin({ pieces: [{ kind: 'line', on }] }).pieces![0]);
    expect([line(['large', 'usual']).on, line(['small']).on, line('large').on, line(['usual', 'small', 'large']).on, line([]).on]).toEqual([['usual', 'large'], 'small', 'large', undefined, undefined]);
    expect(isOn(line(['large', 'usual']), 'small')).toBe(false);
    const css = skinCss({ name: 'x', pieces: [line(['usual', 'large'])] }, PALETTE);
    expect(css).toMatch(/choice-small[^{]*\{ --lines: none/);
    expect(css).not.toContain('--l02');
});

it('new fields of a line pass the door, others do not', () => {
    const { pieces } = readSkin({ pieces: [{ kind: 'line', style: 'stripe', width: 99, second: '#ffffff', sides: ['left', 'top'], x: 999, y: 'much', z: 1 }] });
    expect(pieces).toEqual([{ kind: 'line', style: 'stripe', at: 2, width: 40, color: 'line', second: '#ffffff', sides: ['top', 'left'], x: 40 }]);
    expect(() => readSkin({ pieces: [{ kind: 'line', sides: 'above' }] })).toThrow('piece 1, sides');
});
