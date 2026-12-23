// One click on a card selects it; a double click on its text writes there (InPlaceText.svelte), on a price changes it
// (InPlaceScore.svelte), on its picture opens the frame (PictureTools.svelte).
import { lab } from './flags.svelte';
import { isTouch } from './phone.svelte';

const WAIT = isTouch() ? 320 : 220; // ms for the second click; only on a text, a price or a picture, elsewhere the card is selected at once
let first: ReturnType<typeof setTimeout> | undefined;
let endsEditing = false;

/** The press that ends writing or closes a price does nothing else: its click must not select the card under it. */
export function endEditingWithClick() {
    endsEditing = true;
    addEventListener('pointerdown', () => { endsEditing = false; }, { capture: true, once: true });
}

export function cardClick(e: MouseEvent, select: () => void) {
    const target = e.target as Element;
    if (endsEditing || target.closest('[contenteditable=true], .offered, .price.open p') || (!isTouch() && target.closest('.in-place:empty'))) return;
    if (!target.closest('.in-place, .price p') && !(lab('picture-frame') && target.closest('img'))) return select();

    if (e.detail === 1) {
        first = setTimeout(() => {
            first = undefined;
            select();
        }, WAIT);
    } else if (first) {
        clearTimeout(first);
        first = undefined;
    } else if (e.detail === 2) {
        select(); // a slow double click has selected the card already: takes it back
    }
}
