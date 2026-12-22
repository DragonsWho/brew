// @vitest-environment happy-dom
// Copying between tabs of the editor, and the place a pasted row takes.
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap, makeDefaultApp, pointTypeMap, rowMap, wordMap } from '$core/store/state/app.svelte';
import { buildDemo } from '$lib/creator/lab/demo';
import { copyRow, createNewRow, pasteRow } from '$lib/store/editor/rows';
import { receive } from '$lib/store/editor/shared-clip';

function newGame() {
    for (const map of [choiceMap, pointTypeMap, rowMap, wordMap]) map.clear();
    Object.assign(app, makeDefaultApp());
}
beforeEach(newGame);

it('a pasted row takes the place it was given', () => {
    for (const title of ['a', 'b']) {
        createNewRow(-1);
        app.rows[app.rows.length - 1].title = title;
    }
    copyRow(app.rows[0]);
    for (const [at, order] of [[0, 'aab'], [2, 'aaab'], [4, 'aaaba']] as const) {
        pasteRow(at);
        expect(app.rows.map((row) => row.title).join('')).toBe(order);
        expect(app.rows.map((row) => row.index)).toEqual(app.rows.map((_, i) => i));
    }
});

it('a row from another game brings its points and words, and no dead requirements', () => {
    buildDemo();
    const [candles, name] = [app.rows[4], app.rows[7]].map((row) => {
        copyRow(row);
        return localStorage.getItem('cafeicc-clip')!;
    });
    newGame();
    const from = (newValue: string) => receive(new StorageEvent('storage', { key: 'cafeicc-clip', newValue }));
    from(candles);
    pasteRow(0);
    const [owl, ferryman, cat, nobody] = app.rows[0].objects;
    expect([owl, ferryman, cat].map((x) => x.requireds)).toEqual([[], [], []]);
    expect(nobody.requireds.map((req) => req.reqId)).toEqual([owl.id, ferryman.id, cat.id]); // among themselves they still know each other
    expect(app.pointTypes.map((point) => point.name)).toEqual(['Courage']);
    pasteRow(1); // a second copy gets ids of its own
    expect(new Set(app.rows.flatMap((row) => row.objects.map((x) => x.id))).size).toBe(8);
    from(name);
    pasteRow(0);
    expect([app.words.length, wordMap.size, app.pointTypes.length]).toEqual([1, 1, 1]);
});
