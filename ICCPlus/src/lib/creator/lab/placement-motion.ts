import { tick } from 'svelte';

// Call immediately after changing the array, while the keyed siblings still
// occupy their previous positions. Never animate the hit-test wrappers.
export async function showPlacement(row: number, choice?: number) {
    const section = `.studio-main [data-place-row="${row}"]`;
    const selector = choice === undefined ? section : `${section} [data-place-choice="${choice}"]`;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const previous = new Map<Element, DOMRect>();
    if (!reduced) {
        const siblings = choice === undefined ? '.studio-main [data-place-row]' : `${section} [data-place-choice]`;
        for (const node of document.querySelectorAll(siblings)) {
            const r = node.getBoundingClientRect();
            if (r.bottom > 0 && r.top < innerHeight) previous.set(node, r);
        }
    }
    await tick();
    const item = document.querySelector(selector);
    if (!item) return;
    item.scrollIntoView({ block:'nearest' });
    if (reduced) return;

    const easing = 'cubic-bezier(.2,.78,.24,1)';
    const surface = choice === undefined ? '.studio-row-head' : '.mdc-card';
    for (const [node, from] of previous) {
        if (node === item || !node.isConnected) continue;
        const to = node.getBoundingClientRect();
        if (to.bottom <= 0 || to.top >= innerHeight) continue;
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        const distance = Math.hypot(dx, dy);
        if (distance < 1) continue;
        // Avoid flying across the canvas when the grid wraps or scrolls.
        const ratio = Math.min(1, 56 / distance);
        node.querySelector(surface)?.animate([
            { transform:`translate(${dx*ratio}px, ${dy*ratio}px)` },
            { transform:'none' },
        ], { duration:230, easing });
    }
    const face = item.querySelector(surface);
    face?.animate([
        { opacity:.28, transform:'translateY(-14px) scale(.97)' },
        { opacity:1, transform:'translateY(2px) scale(1)', offset:.75 },
        { opacity:1, transform:'none' },
    ], { duration:310, easing, id:'studio-arrival' });
    if (choice === undefined) {
        item.querySelector(':scope > .row-bg')?.animate([
            { opacity:.35, transform:'translateY(-18px)' },
            { opacity:1, transform:'none' },
        ], { duration:300, easing });
    }
    face?.animate([
        { outline:'2px solid transparent', outlineOffset:'1px' },
        { outline:'2px solid currentColor', outlineOffset:'1px', offset:.33 },
        { outline:'2px solid transparent', outlineOffset:'3px' },
    ], { duration:540 });
}
