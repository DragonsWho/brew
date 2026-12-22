// @vitest-environment happy-dom
// What the author is told when a card does not answer a click.
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { readRules } from '$lib/store/editor/rule-text';
import { whyClosed, type Reason } from '$lib/store/editor/why';

const choice = (id: string, more = {}) => ({ id, title: id.toUpperCase(), text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'gold', name: 'Gold', startingSum: 10, beforeText: '', afterText: '', activatedId: '', belowZeroNotAllowed: true }],
        rows: [{ id: 'r', title: 'Places', allowedChoices: 0, requireds: [], objects: ['a', 'b', 'me'].map((id) => choice(id)) }] });
});
const me = () => choiceMap.get('me')!.choice as any;
const say = ({ met, text, now, parts }: Reason): string => `${met ? '+' : '-'} ${text}${now ? ` (${now})` : ''}${parts ? ` [${parts.map(say).join('; ')}]` : ''}`;
const why = () => whyClosed(me(), app.rows[0]).map(say);

it('every condition, and what is so now', () => {
    expect(why()).toEqual([]);
    me().requireds.push(...readRules('"A"\nnot "B"\ngold >= 12\n"A" or "B"\ntaken(row "Places") >= 1\nif "A": gold > 50'));
    expect(why()).toEqual(['- A', '+ B (not taken)', '- Gold at least 12 (now 10)', '- Any of [- A; - B]', '- Taken in Places: at least 1 (now 0)', '+ Gold more than 50 (does not count now)']);
});
it('points and a full row close a card too', () => {
    me().scores.push({ idx: '1', id: 'gold', value: 15, requireds: [], beforeText: '', afterText: '' });
    expect(why()).toEqual(['- Gold: it costs 15 (now 10)']);
    me().scores.length = 0;
    app.rows[0].allowedChoices = app.rows[0].currentChoices = 1;
    app.rows[0].objects[0].isActive = true;
    expect(why()).toEqual(['- Places: no more than 1 (now 1) [- A]']);
});
it('a text to read is no riddle', () => {
    me().isNotSelectable = true;
    me().requireds.push(...readRules('"A"'));
    expect(why()).toEqual([]);
});
