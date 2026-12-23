// What lies over what: a card let loose and the cards and headings it overlaps now, in its row or in others.
// Within a row a loose card has a layer; the heading and the cards in the grid are at 0. Rows lie as wholes, one above the other (`editorLift`).
import { app } from '$core/store/state/app.svelte';
import type { Choice, Row } from '$core/store/types';
import { freeOf, liftOf } from '$lib/store/editor/free';
import { cardOn } from './loose.svelte';

/** `choice` is missing: the heading of the row. */
export type Thing = { row: Row; choice?: Choice };
const isLoose = (one: Thing) => !!one.choice && !!freeOf(one.choice);
const layerOf = ({ choice }: Thing) => { const free = choice && freeOf(choice); return free ? free.layer ?? 1 : 0; };
const indexOf = ({ row, choice }: Thing) => (choice ? row.objects.indexOf(choice) : -1);
const order = (a: Thing, b: Thing) => a.row === b.row ? layerOf(a) - layerOf(b) || indexOf(a) - indexOf(b) : liftOf(a.row) - liftOf(b.row) || app.rows.indexOf(a.row) - app.rows.indexOf(b.row);
const thingsOf = (row: Row): Thing[] => [{ row }, ...row.objects.map((choice) => ({ row, choice }))];
const nodeOf = ({ row, choice }: Thing) => (choice ? cardOn(choice) : document.querySelector(`[data-place-row] .row-header-${CSS.escape(row.id)}`));

/** The card and what it overlaps, the lowest first. The empty places of a heading count too: they would catch the clicks on a card under them. */
export function pileOf(row: Row, choice: Choice): Thing[] {
    const own = cardOn(choice)?.getBoundingClientRect();
    if (!own) return [{ row, choice }];
    return app.rows.flatMap(thingsOf).filter((one) => {
        if (one.choice === choice) return true;
        const it = nodeOf(one)?.getBoundingClientRect();
        return !!it && it.width > 0 && Math.min(it.right, own.right) - Math.max(it.left, own.left) > 2 && Math.min(it.bottom, own.bottom) - Math.max(it.top, own.top) > 2;
    }).sort(order);
}

function pass(self: Thing, other: Thing, isDown: boolean) {
    const { row, choice } = self;
    if (other.row === row) {
        const all = thingsOf(row).filter((one) => one.choice !== choice).sort(order);
        let at = all.findIndex((one) => one.choice === other.choice) + (isDown ? 0 : 1);
        // The heading and the cards in the grid lie together: past all of them.
        while (isDown ? at > 0 && !isLoose(all[at - 1]) && !isLoose(all[at]) : at < all.length && !isLoose(all[at - 1]) && !isLoose(all[at])) at += isDown ? -1 : 1;
        all.splice(at, 0, self);
        const first = all.findIndex((one) => !isLoose(one)), fixed = all.filter((one) => !isLoose(one)).length;
        all.forEach((one, i) => {
            const free = one.choice && freeOf(one.choice), layer = i < first ? i - first : i - first - fixed + 1;
            if (free && free.layer !== layer) one.choice!.editorFree = { ...free, layer };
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
