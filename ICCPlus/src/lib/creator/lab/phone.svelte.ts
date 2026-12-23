// What a phone does differently: no mouse to hover with, and a keyboard that lies over the page.
import './phone.css';

/** No hover: tools show without it, a text is opened by a double tap. */
export const isTouch = () => matchMedia('(hover: none)').matches;
/** Little room: windows beside a card become sheets at the bottom (phone.css). */
export const isNarrow = () => matchMedia('(max-width: 650px)').matches;

/** For `onmousedown` of tools: a tap on a button would take the focus from the text (in Safari the press of the pointer does not decide that), and writing would end. */
export function keepFocus(e: MouseEvent) {
    if (isTouch() && !(e.target as Element).closest('input, select, textarea, label')) e.preventDefault();
}

/** `--under`: how much of the bottom of the page the keyboard covers; `--seen`: the height that is left. Nothing fixed is moved by the browser itself. */
export function watchKeyboard() {
    const view = visualViewport, root = document.documentElement;
    if (!view) return;
    // Safari on iOS zooms the page into every field with small letters and stays there. This stops only that: two fingers still zoom.
    if (CSS.supports('-webkit-touch-callout', 'none')) document.querySelector<HTMLMetaElement>('meta[name=viewport]')!.content = 'width=device-width,initial-scale=1,maximum-scale=1';
    const measure = () => {
        // Zoomed in with two fingers it is no keyboard.
        const under = view.scale > 1.05 ? 0 : Math.max(0, Math.round(innerHeight - view.height - view.offsetTop));
        root.style.setProperty('--under', `${under}px`);
        root.style.setProperty('--seen', `${Math.round(view.height)}px`);
        root.classList.toggle('typing', innerHeight - view.height > 150 && view.scale <= 1.05);
    };
    // Safari moves the page once more after the keyboard is there, without an event of the view.
    let later: ReturnType<typeof setTimeout>[] = [];
    const again = () => {
        measure();
        later.forEach(clearTimeout);
        later = [150, 400, 800].map((ms) => setTimeout(measure, ms));
    };
    again();
    const stop = new AbortController(), { signal } = stop;
    view.addEventListener('resize', again, { signal });
    view.addEventListener('scroll', again, { signal });
    addEventListener('scroll', measure, { signal, passive: true });
    addEventListener('focusin', again, { signal });
    return () => { stop.abort(); later.forEach(clearTimeout); };
}

/** A sheet at the bottom must not cover what it changes. */
export function showAbove(at: Element, sheet: Element) {
    if (at.closest('.side-panel')) return;
    const it = at.getBoundingClientRect(), room = sheet.getBoundingClientRect().top;
    if (it.bottom > room - 12) scrollBy({ top: Math.min(it.bottom - room + 12, it.top - 40), behavior: 'smooth' });
}
