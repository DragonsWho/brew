// How wide a picture stands on the page, in percent: for a row of the whole page, for a card of the card. Beside the text it is
// the share of the picture. A picture above or below the heading may be wider than the text: the text keeps its width then.
import type { Choice, Row } from '$core/store/types';
import { paintOver, styleFor } from './paint.svelte';

export type Sized = { item: Row | Choice; row: Row; /** It is left or right of the text. */ isBeside: boolean };
const isRow = (item: Row | Choice): item is Row => 'objects' in item;
const get = ({ item, row }: Sized, field: string, least: number) => Number(styleFor(field, isRow(item) ? 'row' : 'one', isRow(item) ? { row } : { row, choice: item })[field] ?? least);
/** The free sides of a heading, in percent of the page. ICC leaves them out while a row has no title. */
const sides = (it: Sized) => isRow(it.item) && it.item.title === '' ? 0 : get(it, 'rowMargin', 0);
const between = (n: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, n)));

export const isWholeRow = ({ item }: Sized) => isRow(item) || !item.privateObjectImageIsOn;
export function pictureWidth(it: Sized) {
    const name = isRow(it.item) ? 'row' : 'object';
    if (it.isBeside) return get(it, `${name}ImageBoxWidth`, 50);
    return Math.round(get(it, `${name}ImageWidth`, 100) * (isRow(it.item) ? 1 - sides(it) / 50 : 1));
}
/** The text of a row, in percent of the page. */
export const textWidth = (it: Sized) => Math.round((1 - sides(it) / 50) * (1 - get(it, 'rowTextPaddingY', 0) / 50) * 100);

export function setPictureWidth(it: Sized, percent: number) {
    const { item, row } = it, name = isRow(item) ? 'row' : 'object';
    const scope = isRow(item) || isWholeRow(it) ? 'row' : 'one', place = isRow(item) ? { row } : { row, choice: item };
    const to = between(percent, 10, it.isBeside ? 90 : 100);
    if (it.isBeside) return paintOver(scope, place, { [`${name}ImageBoxWidth`]: to, [`${name}ImageWidth`]: 100 });
    if (!isRow(item)) return paintOver(scope, place, { objectImageWidth: to });
    const heading = 100 - sides(it) * 2;
    if (item.title === '') return paintOver('row', { row }, { rowImageWidth: to, ...bare(it) });
    if (to <= heading) return paintOver('row', { row }, { rowImageWidth: Math.round(to / heading * 100) });
    const margin = Math.floor((100 - to) / 2);
    paintOver('row', { row }, { rowImageWidth: 100, rowMargin: margin, rowTextPaddingY: between((1 - textWidth(it) / (100 - margin * 2)) * 50, 0, 45) });
}
/** Without a title: no sides at all, or the picture would shrink the moment a title is written. */
const bare = (it: Sized) => ({ rowMargin: 0, rowTextPaddingY: between((1 - textWidth(it) / 100) * 50, 0, 45) });
export const bareHeading = (row: Row) => paintOver('row', { row }, { rowMargin: 0, rowTextPaddingY: 14 });

export function setTextWidth(it: Sized, percent: number) {
    const heading = 100 - sides(it) * 2, to = between(percent, 10, 100);
    if (to <= heading) return paintOver('row', { row: it.row }, { rowTextPaddingY: between((1 - to / heading) * 50, 0, 45), ...(it.row.title === '' ? { rowMargin: 0 } : {}) });
    const margin = Math.floor((100 - to) / 2);
    // Now the heading grows, and the picture keeps its width.
    paintOver('row', { row: it.row }, { rowMargin: margin, rowTextPaddingY: 0, rowImageWidth: between(pictureWidth(it) / (100 - margin * 2) * 100, 5, 100) });
}
