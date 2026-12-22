// @vitest-environment happy-dom
// Google fonts are put into the project: with the letters the game has, without those only tried on.
import { beforeEach, expect, it, vi } from 'vitest';
import { app, makeDefaultApp } from '$core/store/state/app.svelte';
import { embedFont, fontNameIn, insideOf, tidyFonts, useFonts } from '$lib/store/editor/fonts';

const sheet = (name: string) => [['cyrillic', 'U+0301, U+0400-045F'], ['greek', 'U+0370-03FF'], ['latin', 'U+0000-00FF']]
    .map(([part, range]) => `/* ${part} */\n@font-face {\n  font-family: '${name}';\n  src: url(https://fonts.gstatic.com/${name}/${part}.woff2) format('woff2');\n  unicode-range: ${range};\n}`).join('\n');
let isOnline = true;
const asked = vi.fn(async (address: string) => {
    if (!isOnline) throw new Error('offline');
    const family = /family=([^&]+)/.exec(address)?.[1].replace(/\+/g, ' ');
    return new Response(family ? sheet(family) : `file ${address}`);
});
vi.stubGlobal('fetch', asked);
document.head.appendChild = ((node: Node) => node) as never; // no style sheets here
const inside = () => app.customFonts.map((address) => insideOf(address));
const css = (i = 0) => atob(app.customFonts[i].split('base64,')[1]);

beforeEach(() => {
    isOnline = true;
    Object.assign(app, makeDefaultApp());
});

it('goes into the project with the scripts of its texts', async () => {
    app.rows = [{ title: 'Hello', objects: [{ title: 'Привет', text: '' }] }] as never;
    app.googleFonts.push('Lora', 'Old one');
    expect(await embedFont('Lora')).toBe(true);
    expect(inside()).toEqual([{ name: 'Lora', parts: ['cyrillic', 'latin'] }]);
    expect(app.googleFonts).toEqual(['Old one']);
    expect(css()).toContain('src: url(data:font/woff2;base64,' + btoa('file https://fonts.gstatic.com/Lora/latin.woff2'));
    expect(css()).not.toContain('https://');
});
it('letters written later come with the next save, fonts only tried on go', async () => {
    app.rows = [{ title: 'Hello', objects: [] }] as never;
    useFonts(['Inter', 'Creepster']);
    await vi.waitFor(() => expect(inside().length).toBe(2));
    app.styling.objectText = 'Inter';
    app.customFonts.push('https://example.com/own.css');
    app.rows[0].title = 'Привет';
    await tidyFonts();
    expect(app.customFonts.map((address) => insideOf(address)?.parts ?? address)).toEqual([['cyrillic', 'latin'], 'https://example.com/own.css']);
});
it('without the net it stays a link and comes later', async () => {
    isOnline = false;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    app.styling.objectText = 'Neucha';
    useFonts(['Neucha']);
    await tidyFonts();
    expect([app.googleFonts, app.customFonts]).toEqual([['Neucha'], []]);
    isOnline = true;
    await tidyFonts();
    expect([app.googleFonts.length, inside()[0]?.name]).toEqual([0, 'Neucha']);
});
it('leaves the fonts of other games alone', async () => {
    app.googleFonts.push('Roboto Slab');
    expect(tidyFonts()).toBe(undefined);
    expect(app.googleFonts).toEqual(['Roboto Slab']);
});

it.each([
    ['Playfair Display', 'Playfair Display'], ['  open  sans ', 'open sans'],
    ['https://fonts.google.com/specimen/Playfair+Display', 'Playfair Display'], ['https://fonts.google.com/specimen/Exo+2?query=exo', 'Exo 2'],
    ['https://fonts.google.com/noto/specimen/Noto+Sans+KR', 'Noto Sans KR'], ['https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400&display=swap', 'Fira Sans'],
    ['<link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet">', 'Inter'], ['https://fonts.google.com/selection/embed?selection.family=Lora:wght@400', 'Lora'],
])('reads the font in %s', (text, name) => expect(fontNameIn(text)).toBe(name));
