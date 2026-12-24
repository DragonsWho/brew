// What is copied in one tab of the editor can be pasted in another: a row or a card from the demo, from another game.
import { app, choiceMap, pointTypeMap, rowMap, wordMap, groupMap, objectDesignMap, rowDesignMap } from '$core/store/state/app.svelte';
import { copyOf, randomId, type NewId } from './objects';
import type { Picture, Scene } from '$core/store/layout/scene';
import type { Choice, PointType, Requireds, Row, Score, Word } from '$core/store/types';

const KEY = 'cafeicc-clip';
type Clip = { key: 'tmpRow' | 'tmpChoice' | 'tmpRequired' | 'tmpScore'; list: unknown[]; points: PointType[]; words: Word[]; pictures?: Picture[] };
let foreign: Clip | undefined;

export function shareClip(key: string, list: unknown[]) {
    foreign = undefined;
    const text = JSON.stringify(list);
    const clip = { key, list, points: app.pointTypes.filter((point) => text.includes(JSON.stringify(point.id))), words: app.words.filter((word) => word.id && text.includes(JSON.stringify(word.id).slice(1, -1))), pictures: app.pictures?.filter((one) => text.includes(JSON.stringify(one.id))) };
    // Large pictures may not fit in there: then the copy works in this tab only.
    try { localStorage.setItem(KEY, JSON.stringify(clip)); } catch { try { localStorage.removeItem(KEY); } catch { /* storage off */ } }
}
export function receive(e: StorageEvent) {
    if (e.key !== KEY || !e.newValue) return;
    try { foreign = JSON.parse(e.newValue) as Clip; } catch { return; }
    (app as Record<string, unknown>)[foreign.key] = copyOf(foreign.list);
}

/** Before something from another game goes in: the points and words it uses come along, what it cannot have here goes.
 *  Returns how many requirements were left out. */
export function settle(items: (Row | Choice)[]): number {
    if (!foreign || foreign.key !== 'tmpRow' && foreign.key !== 'tmpChoice') return 0;
    const { points, words } = foreign;
    const own = new Set<string>();
    const cards = items.flatMap((item) => 'objects' in item ? item.objects as Choice[] : [item as Choice]);
    for (const card of cards) for (const x of [card, ...card.addons ?? []]) if (x.id) own.add(x.id);
    const text = JSON.stringify(items);
    for (const point of points) {
        if (pointTypeMap.has(point.id) || !text.includes(JSON.stringify(point.id))) continue;
        app.pointTypes.push({ ...copyOf(point), startingSum: point.initValue ?? 0 });
        pointTypeMap.set(point.id, app.pointTypes[app.pointTypes.length - 1]);
    }
    for (const word of words) {
        if (wordMap.has(word.id)) continue;
        app.words.push(copyOf(word));
        wordMap.set(word.id, app.words[app.words.length - 1]);
    }
    if (foreign.pictures?.length) app.pictures ??= [];
    for (const one of foreign.pictures ?? []) if (!app.pictures!.some(({ id }) => id === one.id)) app.pictures!.push(copyOf(one));
    let left = 0;
    const known = (req: Requireds): boolean => {
        if (req.type === 'id' && !own.has(req.reqId.split('/ON#')[0]) && !choiceMap.has(req.reqId.split('/ON#')[0])) return false;
        if (req.requireds) req.requireds = keep(req.requireds);
        if (req.type !== 'or' || !req.orRequireds) return true;
        req.orRequireds = keep(req.orRequireds);
        return req.orRequireds.length > 0;
    };
    const keep = (list: Requireds[]) => list.filter((req) => known(req) || (left++, false));
    const clear = (x: { requireds?: Requireds[]; scores?: Score[]; groups?: string[] }) => {
        if (x.requireds) x.requireds = keep(x.requireds);
        for (const score of x.scores ?? []) if (score.requireds) score.requireds = keep(score.requireds);
        if (x.groups) x.groups = x.groups.filter((id) => groupMap.has(id));
        for (const layer of (x as { scene?: Scene }).scene?.layers ?? []) for (const one of layer.pictures) one.requireds = keep(one.requireds);
    };
    for (const item of items) {
        if (!('objects' in item)) continue;
        clear(item);
        item.rowDesignGroups = (item as Row).rowDesignGroups?.filter((id) => rowDesignMap.has(id));
    }
    for (const card of cards) {
        clear(card);
        card.objectDesignGroups = card.objectDesignGroups?.filter((id) => objectDesignMap.has(id));
        for (const addon of card.addons ?? []) clear(addon as Choice);
    }
    return left;
}
/** A piece of another game keeps its ids where they are free: its parts name each other by them. */
export const foreignId = (): NewId | undefined => foreign && ((old, kind) => old && !choiceMap.has(old) && !rowMap.has(old) ? old : randomId(old, kind));
