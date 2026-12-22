// @vitest-environment happy-dom
// The short lists of the Features panel: what is added, renamed and removed stays in step with the game.
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap, defaultApp, globalReqMap, groupMap, variableMap, wordMap } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { replaceText } from '$core/store/text/words';
import { addShared, addVariable, addWord, removeGroup, removeShared, removeVariable, removeWord, rename, renameWord, usesOf, wordUses } from '$lib/store/editor/lists';
import { addShared as needShared } from '$lib/store/editor/requirements';
import { addGroup, toggle } from '$lib/store/editor/stamps';

const choice = (id: string) => ({ id, title: id.toUpperCase(), text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [] });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', rows: [{ id: 'r', title: 'R', requireds: [], objects: ['a', 'b'].map(choice) }] });
});
const a = () => choiceMap.get('a')!.choice as any;

it('a word in brackets takes its texts along, another one does not', () => {
    const word = addWord();
    a().text = 'Hi [word], [word]!';
    renameWord(word, '[name]');
    word.replaceText = 'Ann';
    expect([a().text, replaceText(a().text), wordUses().get('[name]'), wordMap.has('[word]')]).toEqual(['Hi [name], [name]!', 'Hi Ann, Ann!', 1, false]);
    renameWord(word, 'name');
    renameWord(word, 'nick');
    expect(a().text).toBe('Hi name, name!');
    expect(addWord().id).toBe('[word]');
    removeWord(word);
    expect(app.words.map(({ id }) => id)).toEqual(['[word]']);
});
it('a removed group leaves its cards', () => {
    const group = addGroup('Magic');
    toggle({ kind: 'group', id: group.id }, a());
    expect(a().groups).toEqual([group.id]);
    removeGroup(group);
    expect([a().groups, app.groups, groupMap.size]).toEqual([[], [], 0]);
});
it('shared requirements and switches: named, counted, renamed everywhere, removed', () => {
    const shared = addShared(), variable = addVariable();
    needShared(a(), shared.id);
    a().requireds.push({ type: 'id', required: true, reqId: variable.id, requireds: [], orRequireds: [], orRequired: [] });
    expect([usesOf(new Set([shared.id])).get(shared.id), usesOf(new Set([variable.id])).get(variable.id)]).toEqual([1, 1]);
    rename(variable, variableMap, 'variable', 'night');
    expect([variable.id, variableMap.has('night'), variableMap.has('switch-1')]).toEqual(['night', true, false]);
    expect(rename(variable, variableMap, 'variable', '')).toBe('night');
    removeShared(shared);
    removeVariable(variable);
    expect([app.globalRequirements, globalReqMap.size, app.variables, variableMap.size]).toEqual([[], 0, [], 0]);
});
