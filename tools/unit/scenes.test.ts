// @vitest-environment happy-dom
import JSZip from 'jszip';
import { beforeEach, expect, it, vi } from 'vitest';
import { activatedMap, app, choiceMap, makeDefaultApp, pointTypeMap, rowMap } from '$core/store/state/app.svelte';
import { shownIn, type Layer } from '$core/store/layout/scene';
import type { Choice, Requireds, Row } from '$core/store/types';
import { pictures } from '$lib/store/editor/lighten';
import { renameRefs } from '$lib/store/editor/refs';
import { copyRow, createNewRow } from '$lib/store/editor/rows';
import { addLayer, dropUnused, keepPicture, moveLayer, tidyScene, variants } from '$lib/store/editor/scenes';
import { receive, settle } from '$lib/store/editor/shared-clip';
import { imagesToZip, projectFromZip } from '$lib/store/editor/zip-images';

vi.mock('$lib/store/editor/fonts', () => ({ useFonts: () => {} }));
const png = (n: number, size = 0) => `data:image/png;base64,${Buffer.from(`picture ${n}`.padEnd(size)).toString('base64')}`;
const taken = (id: string) => ({ required: true, type: 'id', reqId: id, requireds: [] }) as unknown as Requireds;
beforeEach(() => {
    for (const map of [activatedMap, choiceMap, pointTypeMap, rowMap]) map.clear();
    Object.assign(app, makeDefaultApp(), { pictures: undefined, scene: undefined });
});

it('the last picture whose requirements are met is seen', () => {
    for (const id of ['glad', 'wild']) choiceMap.set(id, { choice: { id }, row: {} } as never);
    const layer: Layer = { name: '', x: 0, y: 0, w: 10, pictures: variants(['calm', 'glad', 'wild']) }, take = (...ids: string[]) => { activatedMap.clear(); for (const id of ids) activatedMap.set(id, { multiple: 0 }); return shownIn(layer); };
    layer.pictures[1].requireds = [taken('glad')];
    layer.pictures[2].requireds = [taken('wild')];
    expect([take(), take('glad'), take('wild'), take('glad', 'wild')]).toEqual([0, 1, 2, 2]);
    layer.pictures.splice(0, 1);
    take();
    expect(shownIn(layer)).toBe(-1);
});

it('a picture is kept once, and goes when no scene shows it', () => {
    createNewRow(-1);
    const row = app.rows[0], [a, b, c] = [keepPicture(png(1), 'Anna, angry.png'), keepPicture(png(2), 'Anna, angry.png'), keepPicture(png(1), 'again.png')];
    expect([a, b, c]).toEqual(['anna-angry', 'anna-angry-2', 'anna-angry']);
    addLayer(row, 'figure', [a]);
    dropUnused();
    expect(app.pictures!.map((one) => one.id)).toEqual([a]);
    // A copied row still needs them.
    copyRow(row);
    row.scene!.layers = [];
    tidyScene(row);
    expect([row.scene, app.pictures?.length]).toEqual([undefined, 1]);
    app.tmpRow = [];
    dropUnused();
    expect(app.pictures).toBeUndefined();
});

it('a background goes behind the figures', () => {
    const item: Pick<Row, 'scene'> = {}, names = () => item.scene!.layers.map((layer) => layer.name);
    addLayer(item, 'figure', ['a']);
    addLayer(item, 'background', ['b']);
    addLayer(item, 'figure', ['c']);
    addLayer(item, 'background', ['d']);
    expect(names()).toEqual(['Background', 'Background 2', 'Figure 1', 'Figure 2']);
    expect([moveLayer(item.scene!, 3, 1), moveLayer(item.scene!, 3, -1)]).toEqual([3, 2]);
    expect(names()).toEqual(['Background', 'Background 2', 'Figure 2', 'Figure 1']);
});

it('conditions of a scene follow a renamed card', () => {
    const scene = { layers: [{ name: '', x: 0, y: 0, w: 1, pictures: [{ picture: 'old', requireds: [{ type: 'id', reqId: 'old', required: true }] }] }] };
    renameRefs(scene, { choice: new Map([['old', 'new']]) });
    expect(scene.layers[0].pictures[0]).toMatchObject({ picture: 'old', requireds: [{ reqId: 'new' }] });
});

it('scenes go to a zip and come back; large pictures are made as large as their place', async () => {
    const project = { pictures: [{ id: 'a', name: 'a', image: png(1, 5000) }, { id: 'b', name: 'b', image: png(2, 5000) }, { id: 'p', name: 'p', image: png(3, 5000) }], rows: [
        { objectWidth: 'col-12', objects: [{ image: '', scene: { layers: [{ w: 100, isCover: true, pictures: [{ picture: 'a' }] }, { w: 10, pictures: [{ picture: 'b' }, { picture: 'a' }] }] } }] },
        { objectWidth: 'col-12', objects: [], scene: { isPixel: true, layers: [{ w: 50, pictures: [{ picture: 'p' }] }] } }] };
    expect(pictures(project).map(({ node, width }) => [node.id, width])).toEqual([['a', 1920], ['b', 640]]);
    const zip = new JSZip(), out = JSON.parse(JSON.stringify(project));
    imagesToZip(zip, out);
    expect(out.pictures[1].image).toBe('images/P2.png');
    zip.file('project.json', JSON.stringify(out));
    expect(await projectFromZip(await JSZip.loadAsync(await zip.generateAsync({ type: 'uint8array' })))).toEqual(project);
});

it('a card copied to another game brings its pictures, not the conditions that make no sense there', () => {
    const card = { id: 'c1', title: '', requireds: [], scores: [], scene: { layers: [{ name: '', x: 0, y: 0, w: 1, pictures: [{ picture: 'face', requireds: [{ type: 'id', reqId: 'elsewhere', required: true }] }] }] } } as unknown as Choice;
    receive({ key: 'cafeicc-clip', newValue: JSON.stringify({ key: 'tmpChoice', list: [card], points: [], words: [], pictures: [{ id: 'face', name: 'face', image: png(1) }] }) } as StorageEvent);
    const items = JSON.parse(JSON.stringify([card])) as Choice[];
    expect(settle(items)).toBe(1);
    expect([items[0].scene!.layers[0].pictures[0].requireds, app.pictures!.map((one) => one.id)]).toEqual([[], ['face']]);
});
