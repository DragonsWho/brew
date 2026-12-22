// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { app, choiceMap, defaultApp, rowMap } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { nameIds, slug } from '$lib/store/editor/readable-ids';

const choice = (id: string, title: string, more = {}) => ({ id, title, text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
const row = (id: string, title: string, objects: object[]) => ({ id, title, requireds: [], objects });
const needs = (reqId: string) => ({ required: true, type: 'id', reqId, requireds: [], orRequired: [], orRequireds: [] });
const open = (more: object) => initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', ...more });
const ids = () => app.rows.map((r) => [r.id, r.objects.map((c) => c.id)]);

it('makes a short id of a title in any alphabet', () => {
    expect(['<p>The Last <b>Dream</b>!</p>', 'Лес & Река', '구울', '???', 'One two three four five six seven', 'a,b/ON#2{c}'].map(slug))
        .toEqual(['the-last-dream', 'лес-река', '구울', '', 'one-two-three-four-five-six', 'a-b-on-2-c']);
});

it('names a new game once: untouched cards wait, names do not follow a new title', async () => {
    await open({ editorReadableIds: true, customCSS: '.choice-choice-aaaa { color: red }', groups: [{ id: 'g', name: 'G', elements: ['choice-aaaa'], rowElements: ['row-aaaa'] }], rows: [
        row('row-aaaa', 'Places', [
            choice('choice-aaaa', 'Forest', { groups: ['g'] }), choice('choice-bbbb', 'Forest', { requireds: [needs('choice-aaaa/ON#2')] }),
            choice('choice-cccc', 'Choice'), choice('choice-dddd', ''), choice('choice-eeee', 'Choice test'), choice('mine', 'My own id'),
        ]),
    ] });
    expect(nameIds()).toBe(5);
    expect(ids()).toEqual([['places', ['forest', 'forest-2', 'choice-cccc', 'places-1', 'choice-test-2', 'mine']]]);
    expect(app.rows[0].objects[1].requireds[0].reqId).toBe('forest/ON#2');
    expect([app.groups[0].elements, app.groups[0].rowElements, app.customCSS]).toEqual([['forest'], ['places'], '.choice-forest { color: red }']);
    expect([choiceMap.get('forest')?.choice, rowMap.get('places')]).toEqual([app.rows[0].objects[0], app.rows[0]]);

    app.rows[0].objects[0].title = 'Wood';
    app.rows[0].objects[2].title = 'River';
    expect(nameIds()).toBe(1);
    expect(ids()[0][1].slice(0, 3)).toEqual(['forest', 'forest-2', 'river']);
});

it('leaves an older game alone until asked', async () => {
    await open({ editorReadableIds: true, leftover: 'x', rows: [] });
    await open({ rows: [row('ab1c', 'Places', [choice('zz9z', 'Forest'), choice('lamp', ''), choice('dragon-form', 'Dragon')])] });
    expect([(app as any).leftover, app.editorReadableIds]).toEqual([undefined, undefined]);
    expect(nameIds()).toBe(0);
    expect(nameIds(true)).toBe(3);
    expect(ids()).toEqual([['places', ['forest', 'places-1', 'dragon-form']]]);
    app.rows[0].objects[0].id = 'lava'; // a name of four letters is safe from the second time on
    expect(nameIds(true)).toBe(0);
});
