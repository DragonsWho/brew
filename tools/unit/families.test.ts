// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { copyName, families } from '$lib/store/editor/families';
import { differences } from '$lib/store/editor/what-changed';
import { treeOf } from '$lib/store/editor/tree';

const game = (id: string, name: string, more = {}) => ({ id, name, note: '', thumb: '', time: 0, bytes: 0, rows: 1, cards: 1, colors: [], ...more });
const keys = (list: ReturnType<typeof game>[]) => families(list).map(({ key, games }) => [key, games.map(({ id }) => id).join()]);

it('a game and its copies are one family, the first game in front', () => {
    expect(keys([game('c', 'Echo', { of: 'a', note: 'short' }), game('x', 'Other'), game('a', 'Echo'), game('b', 'New name', { of: 'a' })])).toEqual([['a', 'a,c,b'], ['x', 'x']]);
    expect(keys([game('c', 'Echo', { of: 'gone' }), game('b', 'Echo', { of: 'gone' })])).toEqual([['gone', 'c,b']]);
    expect(keys([game('a', 'Echo'), game('b', 'Echo')])).toHaveLength(2); // the same name alone says nothing
});
it('one that only the account has is known by its name', () => {
    const there = game('t', 'Echo – long ending', { note: undefined, thumb: undefined });
    expect(keys([there, game('a', 'Echo')])).toEqual([['a', 'a,t']]);
    expect(keys([{ ...there, name: 'Untitled – x' }, game('a', 'Untitled')])).toHaveLength(2);
    expect(copyName(there, { name: 'Echo' })).toBe('long ending');
});

it('tells two games apart, card by card', () => {
    const card = (id: string, more = {}) => ({ id, title: id, text: '', image: '', scores: [], requireds: [], addons: [], ...more });
    const project = (objects: object[], more = {}) => ({ rows: [{ id: 'r', title: 'Row', titleText: '', objects }], backpack: [], pointTypes: [], ...more });
    const between = (a: object, b: object, isLighter = false) => differences(treeOf(a), treeOf(b), isLighter).map(({ id, kind, what, texts }) => [id, kind, what, texts]);
    const a = project([card('one'), card('two'), card('three', { isActive: true })]);
    expect(between(a, structuredClone(a))).toEqual([]);
    expect(between(a, project([card('one'), card('two'), card('three')]))).toEqual([]); // taken or not is no difference
    expect(between(a, project([card('one', { text: '<b>New</b>', image: 'x' }), card('three'), card('four')]))).toEqual([
        ['two', 'deleted', [], []], ['four', 'added', [], []], ['one', 'changed', ['text', 'picture'], [['', 'New']]]]);
    expect(between(a, project([card('one', { image: 'x' }), card('two'), card('three')]), true)).toEqual([]);
    expect(between(a, project([card('one'), card('two'), card('three')], { pointTypes: [{ id: 'p' }] }))).toEqual([[undefined, 'changed', ['points'], []]]);
});
