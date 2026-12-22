// One click on a card selects it, a double click on its text writes there (InPlaceText.svelte).

const WAIT = 220; // ms for the second click; only on a text, elsewhere the card is selected at once
let first: ReturnType<typeof setTimeout> | undefined;
let endsWriting = false;

/** The press that ends writing does nothing else: its click must not select the card under it. */
export function endWritingWithClick() {
    endsWriting = true;
    addEventListener('pointerdown', () => { endsWriting = false; }, { capture: true, once: true });
}

export function cardClick(e: MouseEvent, select: () => void) {
    const target = e.target as Element;
    if (endsWriting || target.closest('[contenteditable=true], .in-place:empty, .price p')) return;
    if (!target.closest('.in-place')) return select();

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
