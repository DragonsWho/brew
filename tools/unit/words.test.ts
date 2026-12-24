// The editor in other languages: what the build makes of the markup, and that no language file can break a sentence or the demo.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { translate } from '../words/plugin.mjs';
import { many, t } from '$lib/store/editor/words.svelte';

const made = (markup: string) => translate(markup)?.code.split('\n<script')[0];
describe('the texts of the markup', () => {
    it('a sentence with values in it is one text', () => {
        expect(made('<b>{n} taken: clear</b>')).toBe('<b>{_t("{} taken: clear", n)}</b>');
        expect(made(`<i>{is ? 'On' : 'Off it'}</i>`)).toBe('<i>{(is) ? _t("On") : _t("Off it")}</i>');
        expect(made(`<i>{n === 1 ? 'card' : 'cards'}</i>`)).toBe('<i>{_many(n, "card", "cards")}</i>');
        expect(made('<b title="Close it">×</b>')).toBe('<b title={_t("Close it")}>×</b>');
    });
    it('leaves everything else', () => {
        expect(made('<b class="wide one">{name}</b><code>some code</code><p translate="no">Some words</p>')).toBeUndefined();
    });
    it('English is what the source says', () => {
        expect(t('{} of {}', 1, 2)).toBe('1 of 2');
        expect(many(1, 'card', 'cards') + many(2, 'card', 'cards')).toBe('cardcards');
    });
});

const DIR = 'ICCPlus/src/lib/words/', holes = (text: string) => text.match(/\{\d?\}/g)?.length ?? 0;
const demo = [...fs.readFileSync('ICCPlus/src/lib/creator/lab/demo.ts', 'utf8').matchAll(/title: '([^']+)'/g)].map(([, title]) => title);
describe.each(fs.readdirSync(DIR).filter((name) => name.endsWith('.json') && name !== 'xx.json'))('%s', (name) => {
    const words: Record<string, string> = JSON.parse(fs.readFileSync(DIR + name, 'utf8'));
    it('keeps the values of every sentence', () => {
        expect(Object.entries(words).filter(([key, said]) => !said || holes(key) !== holes(said))).toEqual([]);
    });
    it('the cards of the demo can be told apart by their titles', () => {
        const said = demo.map((title) => words[title] ?? title);
        expect(said.filter((title, i) => said.indexOf(title) !== i || title.includes('"'))).toEqual([]);
    });
});
