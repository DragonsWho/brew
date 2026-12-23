// What lies over what: a card let loose and the cards it overlaps now, in its row or in others.
// Within a row a loose card has a layer; those in the grid are at 0. Rows lie as wholes, one above the other (`editorLift`).
import { app } from '$core/store/state/app.svelte';
import type { Choice, Row } from '$core/store/types';
import { freeOf, liftOf } from '$lib/store/editor/free';
import { cardOn } from './loose.svelte';

export type Thing = { row: Row; choice: Choice };
const layerOf = (choice: Choice) => { const free = freeOf(choice); return free ? free.layer ?? 1 : 0; };
const order = (a: Thing, b: Thing) => a.row === b.row ? layerOf(a.choice) - layerOf(b.choice) || a.row.objects.indexOf(a.choice) - b.row.objects.indexOf(b.choice)
    : liftOf(a.row) - liftOf(b.row) || app.rows.indexOf(a.row) - app.rows.indexOf(b.row);

/** The card and those it overlaps, the lowest first. */
export function pileOf(row: Row, choice: Choice): Thing[] {
    const own = cardOn(choice)?.getBoundingClientRect();
    if (!own) return [{ row, choice }];
    return app.rows.flatMap((row) => row.objects.map((choice) => ({ row, choice }))).filter((one) => {
        if (one.choice === choice) return true;
        const it = cardOn(one.choice)?.getBoundingClientRect();
        return !!it && it.width > 0 && Math.min(it.right, own.right) - Math.max(it.left, own.left) > 2 && Math.min(it.bottom, own.bottom) - Math.max(it.top, own.top) > 2;
    }).sort(order);
}

function pass(self: Thing, other: Thing, isDown: boolean) {
    const { row, choice } = self;
    if (other.row === row) {
        const all = row.objects.map((choice) => ({ row, choice })).sort(order).map((one) => one.choice).filter((one) => one !== choice);
        let at = all.indexOf(other.choice) + (isDown ? 0 : 1);
        // Those in the grid lie together: past all of them.
        while (isDown ? at > 0 && !freeOf(all[at - 1]) && !freeOf(all[at]) : at < all.length && !freeOf(all[at - 1]) && !freeOf(all[at])) at += isDown ? -1 : 1;
        all.splice(at, 0, choice);
        const first = all.findIndex((one) => !freeOf(one)), grid = all.filter((one) => !freeOf(one)).length;
        all.forEach((one, i) => {
            const free = freeOf(one), layer = first < 0 ? i + 1 : i < first ? i - first : i - first - grid + 1;
            if (free && free.layer !== layer) one.editorFree = { ...free, layer };
        });
        return;
    }
    const [low, high] = isDown ? [row, other.row] : [other.row, row];
    high.editorLift = liftOf(low) + (app.rows.indexOf(high) > app.rows.indexOf(low) ? 0 : 1);
    // No higher than needed.
    const levels = [...new Set([0, 1, ...app.rows.map(liftOf)])].sort((a, b) => a - b);
    for (const one of app.rows) if (one.editorLift !== undefined) one.editorLift = levels.indexOf(one.editorLift);
}
/** One card down or up, or past all of them. */
export function moveLayer(row: Row, choice: Choice, isDown: boolean, isWhole: boolean) {
    for (let left = 60; left--;) {
        const pile = pileOf(row, choice), at = pile.findIndex((one) => one.choice === choice), other = pile[at + (isDown ? -1 : 1)];
        if (!other) return;
        pass(pile[at], other, isDown);
        if (!isWhole) return;
    }
}
