// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { activatedMap, app, choiceMap, rowMap } from '$core/store/state/app.svelte';
import { readTalk, readTalkEntry, say, startOver, talkEntries, talkNow, talks } from '$core/store/engine/talk';
import { shownText } from '$core/store/text/living';
import type { Choice } from '$core/store/types';

const needs = (id: string) => [{ type: 'id', reqId: id, required: true, requireds: [], orRequired: [], id: '', beforeText: '', afterText: '' }] as unknown as Choice['requireds'];
const take = (id: string) => activatedMap.set(id, { multiple: 0 });
beforeEach(() => { activatedMap.clear(); talks.clear(); choiceMap.clear(); rowMap.clear(); app.rows = []; });

it('a part of a text is there while its condition is true, the other case while it is not', () => {
    const html = 'You <span data-if="if-1">feel <b>magic</b></span><span data-not="if-1">see dust</span>.', rules = [{ id: 'if-1', requireds: needs('mage') }];
    expect(shownText(html, rules)).toBe('You <span data-not="if-1">see dust</span>.');
    take('mage');
    expect(shownText(html, rules)).toBe('You <span data-if="if-1">feel <b>magic</b></span>.');
    expect(shownText(html, [])).toBe(html); // a rule that is gone hides nothing
    expect(shownText('a < b & c', rules)).toBe('a < b & c');
});

const SHOP = `What do you want?
> A sword
  Five coins.
  > Deal {take do-1}
    Here it is.
  > Too much
    Then go.
> {if if-1} Show the staff
  He bows. {back}
> Leave`;
const shop = () => ({ id: 'shop', talk: SHOP, textRules: [{ id: 'if-1', requireds: needs('mage') }, { id: 'do-1', requireds: [], activateThisChoice: 'sword' }] }) as unknown as Choice;

it('a conversation is read by its indents, or by the number of signs', () => {
    const { start, lines } = readTalk(SHOP);
    expect(start.answers.map((x) => x.say)).toEqual(['A sword', 'Show the staff', 'Leave']);
    expect(lines[0].answers.map((x) => [x.say, x.text, x.takes])).toEqual([['Deal', 'Here it is.', ['do-1']], ['Too much', 'Then go.', []]]);
    expect(readTalk('Hi\n> A\na\n>> B\nb\n>> C\n> D').start.answers.map((x) => [x.say, x.text, x.answers.map((y) => y.say)])).toEqual([['A', 'a', ['B', 'C']], ['D', '', []]]);
    expect(readTalk('Hi\n> A\nno indent\n> B').start.answers.map((x) => x.text)).toEqual(['no indent', '']);
    expect(readTalk('').start.answers).toEqual([]);
});

it('what is said stays, conditions open answers, {back} returns to them, a save keeps the way', async () => {
    const choice = shop();
    choiceMap.set('shop', { choice, row: {} as never });
    const now = () => { const { said, answers } = talkNow(choice); return [said.map((x) => x.say), answers.map((x) => x.say)]; };
    expect(now()).toEqual([[], ['A sword', 'Leave']]);
    take('mage');
    expect(now()[1]).toEqual(['A sword', 'Show the staff', 'Leave']);
    await say(choice, talkNow(choice).answers[1], { linkedObjects: [] });
    expect(now()).toEqual([['Show the staff'], ['A sword', 'Show the staff', 'Leave']]);
    await say(choice, talkNow(choice).answers[0], { linkedObjects: [] });
    await say(choice, talkNow(choice).answers[1], { linkedObjects: [] });
    expect(now()).toEqual([['Show the staff', 'A sword', 'Too much'], []]);
    const [entry] = talkEntries();
    expect(entry).toBe('shop/TALK#3.0.2');
    talks.clear();
    expect(readTalkEntry(entry)).toBe(true);
    expect(now()[0]).toHaveLength(3);
    expect(readTalkEntry('shop/ON#2')).toBe(false);
    choice.talk = 'All is new\n> Yes'; // a way that is no longer there
    expect(now()).toEqual([[], ['Yes']]);
    await startOver(choice, { linkedObjects: [] });
    expect(talks.size).toBe(0);
});

it('a row has a conversation too, and a save keeps it', async () => {
    const row = { id: 'inn', talk: 'Hello\n> Hi\n  Sit down.' };
    rowMap.set('inn', row as never);
    await say(row, talkNow(row).answers[0], { linkedObjects: [] });
    const [entry] = talkEntries();
    expect(entry).toBe('inn/TALK#0');
    talks.clear();
    expect(readTalkEntry(entry)).toBe(true);
    expect(talkNow(row).said.map((x) => x.text)).toEqual(['Sit down.']);
});
