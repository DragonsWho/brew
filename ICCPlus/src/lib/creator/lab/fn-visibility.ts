// Lab 'functions-filter' / 'functions-common-first': show or hide controls inside a Functions panel.
// Display only (style.display); never touches project data. Re-applies when the panel's DOM changes.
const CONTROLS = '.mdc-form-field, .mdc-text-field, .mdc-select';

export type FnVisibility = { query: string; commonOnly: boolean; common: Set<string>; onHidden: (n: number) => void };

function apply(root: HTMLElement, o: FnVisibility) {
    const q = o.query.trim().toLowerCase();
    const commonOnly = o.commonOnly && !q;
    let hidden = 0;
    root.querySelectorAll(CONTROLS).forEach((el) => {
        const text = (el.textContent ?? '').trim();
        let show = !q || text.toLowerCase().includes(q);
        if (show && commonOnly && el.classList.contains('mdc-form-field')) {
            const box = el.querySelector('input[type=checkbox]') as HTMLInputElement | null;
            if (box && !box.checked && !o.common.has(text)) { show = false; hidden++; }
        }
        const p = el.parentElement;
        const target = p && p.className.includes('col') && p.querySelectorAll(CONTROLS).length === 1 ? p : el;
        (target as HTMLElement).style.display = show ? '' : 'none';
    });
    o.onHidden(hidden);
}

/** Watch root; returns a cleanup that disconnects and shows everything again. */
export function watchFnVisibility(root: HTMLElement, o: FnVisibility): () => void {
    let t: ReturnType<typeof setTimeout> | undefined;
    const later = () => { clearTimeout(t); t = setTimeout(() => apply(root, o), 80); };
    const mo = new MutationObserver(later);
    mo.observe(root, { childList: true, subtree: true });
    later();
    return () => {
        mo.disconnect(); clearTimeout(t);
        root.querySelectorAll(CONTROLS).forEach((el) => { (el as HTMLElement).style.display = ''; if (el.parentElement) el.parentElement.style.display = ''; });
    };
}
