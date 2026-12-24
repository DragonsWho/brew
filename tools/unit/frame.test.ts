// @vitest-environment happy-dom
// The bar at the bottom of the editor: the tools and the points are two groups the author pulls along it.
import { expect, it } from 'vitest';
import { placeGroups, readSetup } from '$lib/creator/lab/bar.svelte';

const room = { width: 1000, start: 50, end: 50, tools: 200, points: 100 };
it('the points in the middle, the tools at their left, until one is moved', () => {
    expect(placeGroups(room)).toEqual({ tools: 142, points: 450 });
    expect(placeGroups({ ...room, width: 600 })).toEqual({ tools: 50, points: 278 });
    expect(placeGroups({ ...room, tools: 0 }).points).toBe(450);
});
it('stay in the bar and never lie on each other', () => {
    expect(placeGroups(room, -900, 900)).toEqual({ tools: 50, points: 850 });
    expect(placeGroups(room, 0, 60)).toEqual({ tools: 400, points: 628 });
    expect(placeGroups(room, 100, -300)).toEqual({ tools: 500, points: 150 });
});
it('a setup from before: the menu is no tool any more', () => {
    const { tools, toolsX } = readSetup('{"tools":["menu","row","nothing"],"toolsX":"a"}');
    expect([tools, toolsX]).toEqual([['row'], undefined]);
});
