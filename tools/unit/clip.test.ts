// @vitest-environment happy-dom
// Copying between tabs of the editor, and the place a pasted row takes.
import { beforeEach, expect, it, vi } from 'vitest';
import { app, choiceMap, makeDefaultApp, pointTypeMap, rowMap, wordMap } from '$core/store/state/app.svelte';
import { buildDemo } from '$lib/creator/lab/demo';
import { copyRow, createNewRow, pasteRow } from '$lib/store/editor/rows';
import { receive } from '$lib/store/editor/shared-clip';

function newGame() {
    for (const map of [choiceMap, pointTypeMap, rowMap, wordMap]) map.clear();
    Object.assign(app, makeDefaultApp());
}
beforeEach(newGame);
vi.mock('$lib/store/editor/fonts', () => ({ useFonts: () => {} })); // no net here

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
    // Inside the row they know each other; the mage is in another one.
    const wants = app.rows[2].objects;
    wants[1].requireds[0] = { ...wants[0].requireds[0], reqId: wants[0].id };
    const [keys, effects] = [app.rows[2], app.rows[4]].map((row) => {
        copyRow(row);
        return localStorage.getItem('cafeicc-clip')!;
    });
    newGame();
    const from = (newValue: string) => receive(new StorageEvent('storage', { key: 'cafeicc-clip', newValue }));
    from(keys);
    pasteRow(0);
    const [mage, any, two, not, enough] = app.rows[0].objects;
    expect([mage, two, not].map((x) => x.requireds)).toEqual([[], [], []]);
    expect([any, enough].map((x) => x.requireds[0].reqId)).toEqual([mage.id, app.pointTypes[0].id]);
    expect(app.pointTypes.map((point) => point.name)).toEqual(['Coins']);
    pasteRow(1); // a second copy gets ids of its own
    expect(new Set(app.rows.flatMap((row) => row.objects.map((x) => x.id))).size).toBe(12);
    from(effects);
    pasteRow(0);
    expect([app.words.length, wordMap.size, app.pointTypes.length]).toEqual([1, 1, 1]);
});
