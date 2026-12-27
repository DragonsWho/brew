// What is open next to the cards and the point bar: a price (PriceEditor.svelte), a point type (PointEditor.svelte).
import { isScoreShown } from '$core/store/engine/requirements';
import { app, pointTypeMap } from '$core/store/state/app.svelte';
import type { Choice, PointType, Row, Score } from '$core/store/types';
import type { CardList } from '$lib/store/editor/deeds';
import type { Thing } from '$lib/store/editor/shelf.svelte';
import type { Stamp } from '$lib/store/editor/stamps';
import { isStudio } from './studio';

type Open = { score: Score; choice: Choice; at: HTMLElement };
/** The condition of a case of a price while it is chosen on the page (RuleEditor.svelte); `score`: a case that is there already. */
export const priceWhen = $state<{ ask?: { choice: Choice; base: Score; score?: Score; at: HTMLElement } }>({});
export const PRICE_RULE = 'price';

export const price = $state<{ open: Open | undefined; fresh: Score | undefined; /** A hidden price on its way to or from the pocket of this card. */ moving: Choice | undefined; lastPoint: string | undefined; /** It is there already: look at it, and change it if `isOpen`. */ look?: { score: Score; isOpen?: boolean } }>({ open: undefined, fresh: undefined, moving: undefined, lastPoint: undefined });

/** What a minus typed into the price window means. A habit of the author, kept in this browser. */
export const typedMinus = $state<{ means: 'takes' | 'gives' }>({ means: (() => { try { return localStorage.getItem('brew-minus') === 'gives' ? 'gives' : 'takes'; } catch { return 'takes'; } })() });
export function setTypedMinus(means: 'takes' | 'gives') {
    typedMinus.means = means;
    try { localStorage.setItem('brew-minus', means); } catch { /* storage off: until the page is closed */ }
}

/** Random and calculated scores have more to them than a number: they are changed in the form. */
export const isSimple = (score: Score) => !score.isRandom && !score.useExpression;

/** The player does not see it. The author does: on the card with a crossed eye, or in the pocket of the card. */
export const isHidden = (score: Score) => !!score.id && !isScoreShown(score);
const typeInPocket = (score: Score) => {
    const point = pointTypeMap.get(score.id);
    return !!point?.isNotShownObjects && !!point.editorHiddenOnCards;
};
export const inPocket = (score: Score) => isHidden(score) && (score.editorHidden ?? typeInPocket(score));
export function putInPocket(score: Score, isIn: boolean) {
    if (isIn === typeInPocket(score)) delete score.editorHidden;
    else score.editorHidden = isIn;
}

/** `at`: where it was opened; a point in the pocket is gone from the page by then. */
export const pointEdit = $state<{ open: { point: PointType; at: DOMRect; isNew?: boolean } | undefined; advanced: PointType | undefined }>({ open: undefined, advanced: undefined });

/** The settings of a row (RowPanel.svelte) and of a card (CardPanel.svelte), beside their tools. */
export const rowEdit = $state<{ open: { row: Row; at: HTMLElement; /** Where it was asked for, from the corner of `at`. */ by?: { x: number; y: number } } | undefined }>({ open: undefined });
/** All settings of a row or a card, at the side of the page (AllSettings.svelte). */
export const form = $state<{ open: { row: Row; choice?: Choice } | undefined }>({ open: undefined });
export function openForm(row: Row, choice?: Choice) {
    if (isStudio) form.open = { row, choice };
    else (choice ?? row).isEditModeOn = true;
}
/** Cards for another card to take or drop, clicked on the page (PickCards.svelte). */
export const cardPick = $state<{ open: { row: Row; choice: Choice; at: HTMLElement; key: CardList } | undefined }>({ open: undefined });
export const cardEdit = $state<{ open: { row: Row; choice: Choice; at: HTMLElement } | undefined }>({ open: undefined });
/** Undo may take away what a panel is open for. An effect; what is looked at is there by object, its id may be half typed. */
export function closeGone() {
    const rows = [...app.rows, ...app.backpack], isRow = (row: Row) => rows.includes(row), isCard = (choice: Choice) => rows.some((row) => row.objects.includes(choice));
    if (rowEdit.open && !isRow(rowEdit.open.row)) rowEdit.open = undefined;
    if (cardPick.open && !isCard(cardPick.open.choice)) cardPick.open = undefined;
    if (priceWhen.ask && !priceWhen.ask.choice.scores.includes(priceWhen.ask.base)) priceWhen.ask = undefined;
    if (cardEdit.open && !isCard(cardEdit.open.choice)) cardEdit.open = undefined;
    if (form.open && !(form.open.choice ? isCard(form.open.choice) : isRow(form.open.row))) form.open = undefined;
    if (price.open && !price.open.choice.scores.includes(price.open.score)) price.open = undefined;
    if (pointEdit.open && !app.pointTypes.includes(pointEdit.open.point)) pointEdit.open = undefined;
}
/** A picture for a row or a card, or the one it has into the frame (PictureTools.svelte). */
export const pictureAsk = $state<{ now?: { item: Row | Choice; row: Row; what?: File } }>({});
/** Asks the toolbar to put this on the cards that are clicked (InsertTools.svelte). */
export const stampOn = $state<{ ask: Stamp | undefined; /** A group some card or row shall ask for. */ need?: string; /** From the shelf: where it goes is clicked next. */ thing?: Thing }>({ ask: undefined });
