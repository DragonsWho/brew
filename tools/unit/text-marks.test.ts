// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap } from '$core/store/state/app.svelte';
import { offers, readMarks, tidyRules, writeMarks, type WithTexts } from '$lib/store/editor/text-marks';
import { readTalkText, writeTalk } from '$lib/store/editor/talk-text';
import { textCss } from '$lib/store/editor/text-styles';

beforeEach(() => {
    choiceMap.clear();
    delete app.textStyles;
    for (const [id, title] of [['mage', 'Mage'], ['key', 'The old key'], ['sword', 'Sword']]) choiceMap.set(id, { choice: { id, title } as never, row: {} as never });
});
const read = (text: string, item: WithTexts = {}) => readMarks(text, item).html;

it('marks around words become tags', () => {
    expect(read('A **big** and *slanted* __line__')).toBe('A <b>big</b> and <i>slanted</i> <u>line</u>');
    expect(read('He said: !!run!!')).toBe('He said: <span class="t-shout">run</span>');
    expect(read('2##psst##, ||a secret||.')).toBe('<span class="t-whisper">psst</span>, <span class="t-secret">a secret</span>.');
    expect(read('**very ==poor==** ==**a**==')).toBe('<b>very <span class="t-marker">poor</span></b> <span class="t-marker"><b>a</b></span>');
    expect(textCss()).toMatch(/\.t-shout \{/);
    expect(read('{if Mage: **a** *b*}')).toBe('<span data-if="if-1"><b>a</b> <i>b</i></span>');
    expect(read('**all <i>of</i> it**')).toBe('<b>all <i>of</i> it</b>');
});
it.each(['Wow!! Really!!', '2 * 3 * 4', 'a*b*c', '****', '1 == 1', '<a href="x**y**">z</a>', 'What!? No!!!', '!! !!', '**open <b>x**</b>', 'a || b || c'])('%s is left alone', (text) => { expect(read(text)).toBe(text); });

it('{if} takes names of cards, another text after the bar, and says what it does not know', () => {
    const item: WithTexts = {};
    expect(read('You {if Mage: feel <b>magic</b> | see dust}.', item)).toBe('You <span data-if="if-1">feel <b>magic</b></span><span data-not="if-1">see dust</span>.');
    expect(item.textRules).toMatchObject([{ id: 'if-1', requireds: [{ type: 'id', reqId: 'mage', required: true }] }]);
    expect(read('{if The old key: It fits.} {if not Mage: x} {if Mage: again}', item)).toBe('<span data-if="if-2">It fits.</span> <span data-if="if-3">x</span> <span data-if="if-1">again</span>');
    expect(item.textRules).toHaveLength(3);
    const wrong = readMarks('{if Dragon: x} {if Mage x} {if Mage: y', {});
    expect(wrong.html).toBe('{if Dragon: x} {if Mage x} {if Mage: y');
    expect(wrong.errors).toHaveLength(3);
    expect(read('{if Mage: a {if Sword: b | c} d}', {})).toBe('<span data-if="if-1">a <span data-if="if-2">b</span><span data-not="if-2">c</span> d</span>');
    expect(read('{hint mana: What &quot;spells&quot; cost.}')).toBe('<span data-tip="What &quot;spells&quot; cost.">mana</span>');
});

it('rules nobody names go, words without a condition stay as words', () => {
    const item: WithTexts = { text: 'a <span data-if="if-1">b</span><span data-not="if-1">c</span> <span data-if="if-2">d</span>', textRules: [{ id: 'if-1', requireds: [] }, { id: 'if-2', requireds: [{}] as never }, { id: 'if-3', requireds: [{}] as never }] };
    tidyRules(item);
    expect(item.text).toBe('a b <span data-if="if-2">d</span>');
    expect(item.textRules!.map((x) => x.id)).toEqual(['if-2']);
});

it('a conversation is written with names and kept with ids', () => {
    const item: WithTexts = {}, text = 'Hi\n> {if Mage} Bow\n  Oh. {back}\n> Buy {take Sword}';
    expect(readTalkText(text, item)).toEqual([]);
    expect(item.talk).toBe('Hi\n> {if if-1} Bow\n  Oh. {back}\n> Buy {take do-1}');
    expect(item.textRules).toMatchObject([{ id: 'if-1' }, { id: 'do-1', activateThisChoice: 'sword' }]);
    const shown = writeTalk(item);
    expect(shown.replace(/"/g, '')).toBe(text);
    expect(readTalkText(shown, item)).toEqual([]);
    expect(item.textRules).toHaveLength(2);
    expect(readTalkText('> {take Axe} x', item)).toMatchObject([{ line: 1 }]);
    readTalkText(' ', item);
    expect(item).toEqual({});
});

it.each(['{if "Mage": You feel **magic** | Dust}, !!run!! 5##now##', '{hint mana: The breath} *is* __here__', '> {if "Mage"} **Bow** {take "Sword"}', 'a &amp; b', '{if "Mage": a {if "Sword": b | c} d}'])('a line of a conversation keeps marks both ways: %s', (text) => {
    const item: WithTexts = {};
    expect(readTalkText(text, item)).toEqual([]);
    expect(writeTalk(item)).toBe(text);
    expect(item.talk).not.toContain('**');
});
it('a tag without a mark of its own stays', () => { expect(writeMarks('<i class="x">a</i> <b>b</b><br>', {})).toBe('<i class="x">a</i> **b**<br>'); });

it('after a brace come the things that can stand there', () => {
    const labels = (before: string, isTalk = false) => offers(before, ': ', isTalk).map(({ label }) => label);
    expect(labels('x {')).toHaveLength(2);
    expect(labels('x {', true)).toHaveLength(5);
    expect(offers('{h', ': ')).toEqual([{ label: 'hint word: explanation', insert: 'int ', cut: 0 }]);
    expect(offers('{if Ma', ': ')).toEqual([{ label: 'Mage', insert: '"Mage": ', cut: 2 }]);
    expect(offers('{take key', ': ', true)).toMatchObject([{ label: 'The old key', insert: '"The old key"}', cut: 3 }]);
    expect(labels('{if Mage: a')).toEqual([]);
    expect(labels('{if Mage: a}')).toEqual([]);
});
