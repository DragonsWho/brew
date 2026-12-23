// Letting cards loose on the page and putting them back: what the panel and the mouse share. The shape of the data is in free.ts.
import { tick } from 'svelte';
import { choiceMap } from '$core/store/state/app.svelte';
import type { Choice, Row } from '$core/store/types';
import { freeOf, type Free } from '$lib/store/editor/free';
import { addChoice } from '$lib/store/editor/rows';

export const cardOn = (choice: Choice) => document.querySelector<HTMLElement>(`[data-place-row] [data-card="${CSS.escape(choice.id)}"]`);
/** What stands in the grid of the row for a card. */
export const boxOf = (choice: Choice) => cardOn(choice)?.parentElement?.parentElement ?? undefined;
/** A loose card that lies under the empty places of a heading or a row, where the mouse is. */
export function looseUnder(el: Element, x: number, y: number) {
    if (el.closest('[data-card], [data-card-tools], .in-place-text, .row-tools, button') || !el.closest('[data-place-row]')) return;
    return document.elementsFromPoint(x, y).map((one) => one.closest<HTMLElement>('[data-place-row] [data-card]')).find((one) => one && freeOf(choiceMap.get(one.dataset.card!)?.choice as Choice)) ?? undefined;
}
/** The cards' part of a row, and one percent of its width in px. */
export function fieldOf(row: Row) {
    const page = document.querySelector<HTMLElement>(`[data-place-row] .row-bg-${CSS.escape(row.id)}`);
    const field = page && [...page.children].find((el) => el.matches('.row:not(.row-header)'));
    return field ? { rect: field.getBoundingClientRect(), unit: page.clientWidth / 100 } : undefined;
}

export function letLoose(row: Row, choices: Choice[]) {
    const field = fieldOf(row);
    if (!field) return;
    const { rect, unit } = field;
    // First all are measured: each that leaves lets the others move up.
    const places = choices.filter((choice) => !freeOf(choice)).map((choice) => [choice, (boxOf(choice) ?? cardOn(choice))?.getBoundingClientRect()] as const);
    for (const [choice, box] of places) if (box) choice.editorFree = { x: (box.left - rect.left) / unit, y: (box.top - rect.top) / unit, w: box.width / unit, text: 16 / unit, layer: 1 } satisfies Free;
    void fitHeight(row);
}
export function putBack(row: Row, choices: Choice[]) {
    for (const choice of choices) delete choice.editorFree;
    if (row.objects.some((choice) => freeOf(choice))) void fitHeight(row);
    else delete row.editorFree;
}
/** A row with nothing left in its grid has no height of its own: it gets that of its lowest card, unless the author has set one. */
export async function fitHeight(row: Row) {
    await tick();
    const field = fieldOf(row);
    if (!field || row.editorFree?.isFixed || !row.objects.length) return;
    if (!row.objects.every((choice) => freeOf(choice))) return void delete row.editorFree;
    const lowest = Math.max(...row.objects.map((choice) => (boxOf(choice)?.getBoundingClientRect().bottom ?? field.rect.top) - field.rect.top));
    row.editorFree = { height: Math.max(2, lowest / field.unit) };
}
/** A picture that is only looked at, anywhere in the row. */
export async function addPicture(row: Row, file: File, at?: { x: number; y: number }) {
    const image = await new Promise<string>((done) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result as string);
        reader.readAsDataURL(file);
    });
    const field = fieldOf(row);
    const shape = new Image();
    shape.src = image;
    await shape.decode().catch(() => {});
    addChoice(row);
    // At most a quarter of the row wide and as high; a small picture is not blown up.
    const picture = row.objects.at(-1)!, unit = field?.unit ?? 12, w = Math.min(25, 25 * (shape.naturalWidth / shape.naturalHeight || 1), Math.max(4, (shape.naturalWidth || 300) / unit));
    const place = field && at ? { x: (at.x - field.rect.left) / unit - w / 2, y: (at.y - field.rect.top) / unit - w / 3 } : { x: 50 - w / 2, y: 1 };
    Object.assign(picture, { title: '', text: '', image, isNotSelectable: true, template: 1, editorFree: { ...place, w, text: 16 / unit, layer: 2, isBare: true } satisfies Free });
    void fitHeight(row);
    return picture;
}
