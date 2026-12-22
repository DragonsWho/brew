// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { activatedMap, app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { checkRequirements } from '$core/store/engine/requirements';
import { readRules, suggest, writeRules } from '$lib/store/editor/rule-text';

const choice = (id: string, title: string) => ({ id, title, text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], isSelectableMultiple: id === 'apple', isMultipleUseVariable: id === 'apple', multipleUseVariable: 0 });
beforeEach(async () => {
    const point = (id: string, name: string, startingSum: number) => ({ id, name, startingSum, beforeText: '', afterText: '', activatedId: '' });
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [point('p1', 'Gold', 10), point('p2', 'Soul gems', 3)],
        groups: [{ id: 'g1', name: 'Magic', elements: ['lake', 'mill'], rowElements: [] }], words: [{ id: 'hero', replaceText: 'Bob' }], variables: [{ id: 'won', isTrue: false }],
        globalRequirements: [{ id: 'q1', name: 'Rich', requireds: [{ type: 'points', reqId: 'p1', required: true, operator: '2', reqPoints: 10, cmpType: 0, requireds: [], orRequired: [], orRequireds: [], more: [] }] }],
        rows: [{ id: 'r1', title: 'Places', currentChoices: 0, requireds: [], objects: [choice('forest', '<p>The forest</p>'), choice('lake', 'Lake'), choice('mill', 'Mill'), choice('t1', 'Twin'), choice('t2', 'Twin'), choice('apple', 'Apple')] }] });
});
const met = (text: string, ...taken: string[]) => {
    activatedMap.clear();
    for (const id of taken) activatedMap.set(id, { multiple: 0 });
    app.rows[0].currentChoices = taken.length;
    return checkRequirements(readRules(text));
};
const again = (text: string) => writeRules(readRules(text)).text;

it('writes what it reads', () => {
    for (const line of ['"The forest"', 'not "Lake"', '2 of ("Lake", "Mill", not "The forest")', '1 missing of ("Lake", "Mill")', 'Gold >= 10', '"Soul gems" < Gold * 2 + 5', 'uses("Apple") > 1',
        'taken(row "Places") >= 2', 'taken(group "Magic") != 1', 'taken() <= 3', 'shared("Rich")', 'not shared("Rich")', 'word("hero") = "Bob" or "Ann"', 'if "The forest" and not "Lake": Gold > 3',
        'formula {point:p1} > 3', '"t1"', '"won"', '"Apple" x2', '1 of (2 of ("Lake", "Mill"), Gold = 0)']) expect(again(line)).toBe(line);
    expect(['forest and lake', '(lake or MILL)', 'lake or mill or forest', 'not (lake or mill)', 'not gold ≥ 4', 'lake and mill or t1', 'gold = uses(apple)', '# note', 'taken("Places") == 1'].map(again)).toEqual([
        '"The forest"\n"Lake"', '"Lake" or "Mill"', '"Lake" or "Mill" or "The forest"', '2 missing of ("Lake", "Mill")', 'Gold < 4', '1 of (2 of ("Lake", "Mill"), "t1")', 'Gold = 0 + uses("Apple")', '', 'taken(row "Places") = 1']);
});

it('means what it says', () => {
    expect([met('lake and mill or forest', 'lake'), met('lake and mill or forest', 'lake', 'mill'), met('lake and mill or forest', 'forest')]).toEqual([false, true, true]);
    expect([met('not (lake or mill)'), met('not (lake or mill)', 'mill'), met('not (lake and mill)', 'mill'), met('not (lake and mill)', 'mill', 'lake')]).toEqual([true, false, true, false]);
    expect([met('gold >= "soul gems" * 3 + 1'), met('gold >= "soul gems" * 3 + 2'), met('not gold > 9')]).toEqual([true, false, false]);
    expect([met('taken(row places) >= 2', 'lake'), met('taken(row places) >= 2', 'lake', 'forest'), met('taken(group magic) >= 2', 'lake', 'forest')]).toEqual([false, true, false]);
    expect([met('if lake: mill'), met('if lake: mill', 'lake'), met('if lake: mill', 'lake', 'mill')]).toEqual([true, false, true]);
    expect([met('word(hero) = "Bob"'), met('word(hero) != "Bob"'), met('shared(rich)'), met('not shared(rich)')]).toEqual([true, false, true, false]);
    (choiceMap.get('apple')!.choice as any).multipleUseVariable = 10;
    expect([met('gold = uses(apple)'), met('gold < uses(apple)')]).toEqual([true, false]);
});

it('keeps what did not change, and what it cannot write', () => {
    const old = readRules('forest\ngold > 1');
    old[0].customText = 'Go there first';
    const odd = { type: 'points', reqId: 'gone', required: true, requireds: [] } as any;
    const { text, kept } = writeRules([...old, odd]);
    expect(text).toBe('"The forest"\nGold > 1\nkeep 1');
    const now = readRules('gold > 2\nkeep 1\n"the forest"', [...old, odd], kept);
    expect([now[1], now[2], now[0].reqPoints]).toEqual([odd, old[0], 2]);
    expect(now[2]).toBe(old[0]);
});

it('says what is wrong and where', () => {
    const wrong = (text: string) => { try { readRules(text); } catch (e: any) { return `${e.line}: ${e.message}`; } };
    expect(['lake\nlakee', 'twin', '"lake', 'gold >= ', 'gold', '2 of (lake, mill', 'lake mill', 'foo(lake)', 'gold > 1 & 2'].map(wrong)).toEqual([
        '2: There is no choice "lakee"', '1: 2 have the name "twin". Use an id: t1, t2', '1: A name is missing its closing "', '1: The name of a kind of points is missing', '1: There is no choice "gold"',
        '1: ")" is missing at the end', '1: "mill" is not expected here', '1: "foo(…)" is unknown: shared, uses, taken, word', '1: Cannot read "& 2"']);
    expect([suggest('la').map((x) => x.text), suggest('"pla').map((x) => x.text)]).toEqual([['Lake', 'taken(row "Places")'].map((x) => x === 'Lake' ? '"Lake"' : x), ['taken(row "Places")']]);
});
