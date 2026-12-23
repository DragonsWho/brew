// @vitest-environment happy-dom
// Frames and effects of a game (skin.ts): what is written into its CSS, and what is not let in from outside.
import { expect, it } from 'vitest';
import { SKINS } from '$lib/creator/lab/skins';
import { isMoving, paintSvg, skinCss, withSkin, type Skin } from '$lib/store/editor/skin';
import { readSkin, readSvg } from '$lib/store/editor/skin-read';

const PALETTE = { page: '#0e1424', card: '#18213a', title: '#e9c66b', text: '#c6ccdc', accent: '#e9c66b', border: '#5c4e2a', taken: '#3a3014', bar: '#0a0f1c' };
const box = (content: string, size = 300) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${content}</svg>`;

it.each(SKINS.map((skin) => [skin.name, skin] as const))('%s is whole and small', (_, skin) => {
    const css = skinCss(skin, PALETTE, { margin: 10 });
    expect(css.split('{').length).toBe(css.split('}').length);
    expect(css).not.toMatch(/\{(line2?|glow|card|page|accent)\}/); // every color is filled in
    expect(css).not.toMatch(/undefined|NaN|https?:(?!\/\/www\.w3\.org)/);
    expect(css.length).toBeLessThan(16_000);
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
