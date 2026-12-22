// @vitest-environment happy-dom
// Groups of requirements: some of several, one inside another (lab flag rules).
import { beforeEach, expect, it } from 'vitest';
import { activatedMap, app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { checkRequirements } from '$core/store/engine/requirements';
import { getChoiceTitle } from '$core/store/text/labels';
import type { Requireds } from '$core/store/types';
import { isWritten, modeOf, modesFor, modeText, nameGroups, putAlone, putTogether, setMode, sortRules, takeOut, toggleChoice, type Mode } from '$lib/store/editor/requirements';

const choice = (id: string) => ({ id, title: id.toUpperCase(), text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [] });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', rows: [{ id: 'r', title: 'R', requireds: [], objects: ['a', 'b', 'c', 'd', 'me'].map(choice) }] });
});
const me = () => choiceMap.get('me')!.choice as any;
const met = (taken: string) => {
    activatedMap.clear();
    for (const id of taken) activatedMap.set(id, { multiple: 0 });
    return checkRequirements(me().requireds);
};
const group = (ids: string): Requireds => {
    let slot = toggleChoice(me(), 'any', ids[0]);
    for (const id of ids.slice(1)) slot = toggleChoice(me(), slot, id);
    return slot as Requireds;
};
const shape = (req: Requireds): any => req.type === 'or' ? [modeOf(req), ...req.orRequireds!.map(shape)] : (req.required ? '' : '!') + req.reqId;

it('every mode says what the engine does', () => {
    const it = group('abc');
    const open = Object.fromEntries(modesFor(3).map((mode) => {
        setMode(it, mode);
        expect(modeOf(it)).toBe(mode);
        return [modeText(mode), [met(''), met('a'), met('ab'), met('abc')].map(Number).join('')];
    }));
    expect(open).toEqual({ 'Any of': '0111', 'All of': '0001', 'At least 2 of': '0011', 'At most 1 of': '1100', 'At most 2 of': '1110', 'None of': '1000' });
});

it('one more or one less keeps the meaning', () => {
    const after = (mode: Mode, id: string) => {
        me().requireds.length = 0;
        const it = group('abc');
        setMode(it, mode);
        toggleChoice(me(), it, id);
        return modeOf(it);
    };
    expect(['all', 'none', 'any', 'least 2', 'most 1'].map((mode) => [after(mode as Mode, 'd'), after(mode as Mode, 'c')])).toEqual([
        ['all', 'all'], ['none', 'none'], ['any', 'any'], ['least 2', 'all'], ['most 1', 'most 1']]);
});

it('one chip on another makes a group, also inside a group', () => {
    for (const id of 'abc') toggleChoice(me(), 'needs', id);
    const [a, b, c] = me().requireds;
    const it = putTogether(me(), b, a) as Requireds;
    expect(me().requireds.map(shape)).toEqual([['any', 'a', 'b'], 'c']);
    putTogether(me(), c, it);
    expect(me().requireds.map(shape)).toEqual([['any', 'a', 'b', 'c']]);
    const inner = putTogether(me(), it.orRequireds![2], it.orRequireds![1]) as Requireds;
    setMode(inner, 'all');
    expect(me().requireds.map(shape)).toEqual([['any', 'a', ['all', 'b', 'c']]]);
    expect([met('a'), met('b'), met('bc')]).toEqual([true, false, true]);
    // Not into itself.
    expect(putTogether(me(), it, inner)).toBeUndefined();
    putAlone(me(), inner.orRequireds![0]);
    takeOut(me(), inner.orRequireds![0]);
    expect(me().requireds.map(shape)).toEqual([['any', 'a'], 'b']);
});

it('a ban on both sides leaves the other card when it becomes one of several', () => {
    toggleChoice(me(), 'not', 'a');
    toggleChoice(me(), 'needs', 'b');
    putTogether(me(), me().requireds[0], me().requireds[1]);
    expect([me().requireds.map(shape), choiceMap.get('a')!.choice.requireds]).toEqual([[['any', 'b', '!a']], []]);
});

it('a condition of a condition, by clicks', () => {
    const it = group('ab');
    const slot = toggleChoice(me(), { when: it }, 'c');
    expect([sortRules(me().requireds).any.length, met(''), met('c'), met('ca')]).toEqual([1, true, false, true]);
    toggleChoice(me(), slot, 'c');
    expect(met('')).toBe(false);
});

it('the card says it in words, with the titles of now', () => {
    const it = group('ab');
    const said = () => { nameGroups(); return getChoiceTitle(me().requireds[0]); };
    expect(said()).toBe('Required: A or B');
    toggleChoice(me(), it, 'c');
    setMode(it, 'none');
    choiceMap.get('b')!.choice.title = 'Lake';
    expect(said()).toBe('Required: none of A, Lake and C');
    setMode(putTogether(me(), it.orRequireds![2], it.orRequireds![1]) as Requireds, 'all');
    setMode(it, 'any');
    expect(said()).toBe('Required: A or (Lake and C)');
    // The author's own words stay.
    Object.assign(me().requireds[0], { editorText: undefined, customText: 'Mine' });
    expect(said()).toBe('Mine');
});

it('written on the card, unless the game keeps its requirements to itself', () => {
    expect(isWritten()).toBe(true);
    toggleChoice(me(), 'needs', 'a');
    expect(me().requireds[0].showRequired).toBe(true);
    me().requireds[0].showRequired = false;
    expect(isWritten()).toBe(false);
    app.defaultUseShowReq = true;
    expect(isWritten()).toBe(true);
});
