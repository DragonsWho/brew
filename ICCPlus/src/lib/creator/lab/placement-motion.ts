import { tick } from 'svelte';
import { app } from '$core/store/state/app.svelte';

type Point = { x: number; y: number };
const tracked = new Set<Animation>();

// A second pickup must use the settled layout, even mid-animation.
export function finishPlacement() {
    for (const animation of tracked) animation.cancel();
    tracked.clear();
}

function play(node: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const animation = node.animate(frames, options);
    tracked.add(animation);
    animation.onfinish = animation.oncancel = () => tracked.delete(animation);
}

const glide = { id: 'studio-glide', duration: 500, easing: 'cubic-bezier(.32,0,.16,1)' };

// Measure before Svelte commits the keyed list. Document coordinates separate
// a layout change from any scrolling needed to reveal an offscreen destination.
export async function showPlacement(row: number, choice?: number, pickup?: Point) {
    finishPlacement();
    const section = `.studio-main [data-place-row="${row}"]`;
    const isRow = choice === undefined;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const previous = new Map<Element, DOMRect>();
    const startY = window.scrollY;
    if (!reduced) {
        const siblings = isRow ? '.studio-main [data-place-row]' : `${section} :is([data-place-choice], [data-card])`;
        for (const node of document.querySelectorAll(siblings)) previous.set(node, node.getBoundingClientRect());
    }
    await tick();
    // A form in a row that is open for editing, else the card on the page.
    const item = document.querySelector(isRow ? section : `${section} [data-place-choice="${choice}"]`)
        ?? (isRow ? null : document.querySelector(`${section} [data-card="${CSS.escape(app.rows[row]?.objects[choice]?.id ?? '')}"]`));
    if (!item) return;
    const rect = item.getBoundingClientRect();
    const bar = item.closest('.s-main')?.querySelector('.pointBar')?.getBoundingClientRect();
    const bottom = bar && bar.bottom >= innerHeight - 1 ? bar.top : innerHeight;
    // Leave the viewport alone if the landing is already in view.
    if (rect.top > bottom - 76 || rect.bottom < 76) {
        window.scrollBy({ top: rect.top - Math.min(100, bottom / 5), behavior: reduced ? 'instant' : 'smooth' });
    }
    if (reduced) return;

    const changes: [Element, number, number][] = [];
    for (const [node, from] of previous) {
        if (!node.isConnected || node === item) continue;
        const to = node.getBoundingClientRect();
        if (Math.min(from.top, to.top) > innerHeight || Math.max(from.bottom, to.bottom) < 0) continue;
        const dx = from.left - to.left;
        const dy = from.top - to.top + startY - window.scrollY;
        if (Math.abs(dx) + Math.abs(dy) > 1) changes.push([node, dx, dy]);
    }
    for (const [node, dx, dy] of changes) {
        if (!isRow && Math.abs(dy) > 50) {
            // Never sweep across stationary cards when crossing a line break.
            play(node, [
                { transform:`translateY(${Math.sign(dy) * 32}px)`, opacity:0 },
                { transform:'none', opacity:1 },
            ], glide);
        } else {
            play(node, [{ transform:`translate(${dx}px, ${dy}px)` }, { transform:'none' }], glide);
        }
    }

    const old = previous.get(item);
    if (isRow) {
        if (old && old.bottom > 0 && old.top < bottom && Math.abs(old.top - rect.top) < bottom) {
            play(item, [
                { transform:`translateY(${old.top - rect.top}px) scale(.985)`, opacity:.78, zIndex:1 },
                { transform:'none', opacity:1, zIndex:1 },
            ], { ...glide, id:'studio-arrival' });
            return;
        }
        // Open the row and displace its neighbours on the very same curve.
        play(item, [
            { clipPath:'inset(0 0 100% 0)', opacity:.6 },
            { clipPath:'inset(0 0 0% 0)', opacity:1 },
        ], { ...glide, id:'studio-arrival' });
        return;
    }

    const face = item.matches('[data-card]') ? item : item.querySelector('.mdc-card');
    if (!face) return;
    const x = pickup ? pickup.x - rect.left - rect.width / 2 : old ? old.left - rect.left : 0;
    const y = pickup ? pickup.y - rect.top - rect.height / 2 : old ? old.top - rect.top : -36;
    const scale = pickup ? .48 : old ? .93 : .79;
    const lift = '0 24px 48px -10px #10152655, 0 5px 14px #10152624';
    play(face, [
        { transform:`translate(${x}px, ${y}px) scale(${scale})`, opacity:.38, boxShadow:lift, easing:'cubic-bezier(.28,0,.25,1)' },
        { transform:'translateY(-9px) scale(.985)', opacity:1, boxShadow:lift, offset:.62, easing:'ease-in-out' },
        { transform:'translateY(2px) scale(1)', boxShadow:'0 3px 7px #10152620', offset:.85, easing:'ease-out' },
        { transform:'none', opacity:1 },
    ], { duration:620, id:'studio-arrival' });
}
