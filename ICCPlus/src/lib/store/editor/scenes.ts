// Scenes in the editor (core/store/layout/scene.ts): their layers and the pictures all scenes of the game share.
import { t } from './words.svelte';
import { app } from '$core/store/state/app.svelte';
import type { Layer, Scene, Variant } from '$core/store/layout/scene';
import type { Choice, Row } from '$core/store/types';

export type WithScene = { scene?: Scene };

const scenesIn = (rows: Row[] | undefined) => (rows ?? []).flatMap((row) => [row, ...row.objects]).map((item) => (item as WithScene).scene);
/** Every scene of the game, and those that are only copied so far. */
const allScenes = () => [app.scene, ...scenesIn(app.rows), ...scenesIn(app.backpack), ...scenesIn(app.tmpRow), ...(app.editorShelf ?? []).flatMap(({ kind, data }) => kind === 'row' ? scenesIn([data]) : [(data as WithScene).scene]), ...(app.tmpChoice ?? []).map((choice) => (choice as Choice).scene)].filter((scene) => !!scene);

/** Puts a picture among those of the game, once, and gives its id. */
export function keepPicture(image: string, name = ''): string {
    app.pictures ??= [];
    const known = app.pictures.find((one) => one.image === image);
    if (known) return known.id;
    const base = name.toLowerCase().replace(/\.\w+$/, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'picture', ids = new Set(app.pictures.map((one) => one.id));
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    app.pictures.push({ id, name: name.replace(/\.\w+$/, '') || id, image });
    return id;
}
/** Pictures no scene shows any more go out of the file. */
export function dropUnused() {
    if (!app.pictures) return;
    const used = new Set(allScenes().flatMap((scene) => scene.layers.flatMap((layer) => layer.pictures.map((one) => one.picture))));
    if (app.pictures.some((one) => !used.has(one.id))) app.pictures = app.pictures.filter((one) => used.has(one.id));
    if (!app.pictures.length) delete app.pictures;
}

export const sceneOf = (item: WithScene): Scene => (item.scene ??= { layers: [] }, item.scene);
/** The first picture is there from the start, the others wait for their requirements. */
export const variants = (ids: string[]): Variant[] => ids.map((picture) => ({ picture, requireds: [] }));

/** Something in front of all that is there; a background goes behind it and fills the scene. */
export function addLayer(item: WithScene, kind: 'background' | 'figure', ids: string[], name = ''): Layer {
    const { layers } = sceneOf(item), n = layers.filter((layer) => !!layer.isCover === (kind === 'background')).length;
    const layer: Layer = kind === 'background'
        ? { name: name || (n ? t('Background {}', n + 1) : t('Background')), x: 50, y: 50, w: 100, isCover: true, time: .8, pictures: variants(ids) }
        : { name: name || t('Figure {}', n + 1), x: 50, y: 55, w: 35, time: .4, pictures: variants(ids) };
    const at = kind === 'background' ? layers.findLastIndex((one) => one.isCover) + 1 : layers.length;
    layers.splice(at, 0, layer);
    return layers[at];
}
/** One step to the front (1) or to the back (-1). */
export function moveLayer(scene: Scene, at: number, by: 1 | -1): number {
    const to = at + by;
    if (to < 0 || to >= scene.layers.length) return at;
    const [layer] = scene.layers.splice(at, 1);
    scene.layers.splice(to, 0, layer);
    return to;
}
/** An emptied scene is none: the card shows its picture again. */
export function tidyScene(item: WithScene) {
    if (item.scene && !item.scene.layers.length && !item.scene.weather?.length) delete item.scene;
    dropUnused();
}
