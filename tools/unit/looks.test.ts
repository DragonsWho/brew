// @vitest-environment happy-dom
// Every ready look can be read: contrast by WCAG, 4.5 for texts, 3 for big titles.
import { expect, it } from 'vitest';
import { defaultApp } from '$core/store/state/app.svelte';
import { LOOKS, MIX, PLAIN, styleOf } from '$lib/creator/lab/looks';
import { contrast } from '$lib/store/editor/color';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const over = (hex: string, below: string) => { // a half-transparent color on what is below it
    const a = hex.length === 9 ? parseInt(hex.slice(7), 16) / 255 : 1, back = rgb(below);
    return '#' + rgb(hex).map((c, i) => Math.round(c * a + back[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
};
const colors = (gradient?: string) => gradient?.match(/#[0-9A-F]{6}/gi) ?? [];

it.each([...LOOKS, PLAIN.light, PLAIN.dark].map((look) => [`${look.name} ${look.mood}`, look] as const))('%s', (_, { page, head, card, taken, bar }) => {
    const bad: string[] = [];
    const check = (what: string, text: string, backs: string[], least: number) => { for (const back of backs) if (contrast(text, back) < least) bad.push(`${what} ${text} on ${back}: ${contrast(text, back).toFixed(1)}`); };
    const heads = head.gradient ? colors(head.gradient) : [over(head.bg ?? page, page)], cards = card.gradient ? colors(card.gradient) : [over(card.bg, page)];
    check('row title', head.title, heads, 3); check('row text', head.text, heads, 4.5);
    check('card title', card.title, cards, 3); check('card text', card.text, cards, 4.5); check('price', card.price, cards, 4.5);
    check('taken title', taken.title, [taken.bg], 4.5); check('taken text', taken.text, [taken.bg], 4.5);
    check('bar', bar.text, [bar.bg], 4.5); check('plus', bar.plus, [bar.bg], 3); check('minus', bar.minus, [bar.bg], 3);
    check('taken stands out', taken.border, [taken.bg === taken.border ? page : cards[0]], 1.5);
    expect(bad).toEqual([]);
});

it('writes only fields ICC knows', () => {
    const unknown = LOOKS.flatMap((look) => Object.keys(styleOf(look))).filter((key) => !(key in defaultApp.styling));
    expect([...new Set(unknown)]).toEqual([]);
    expect(new Set(LOOKS.map((look) => look.name)).size).toBe(LOOKS.length);
    for (const mood of ['Light', 'Dark', 'Vivid']) expect(LOOKS.filter((look) => look.mood === mood).length).toBe(20); // four full rows
    expect(new Set(MIX).size).toBe(19);
    expect(MIX.every(Boolean)).toBe(true);
});
