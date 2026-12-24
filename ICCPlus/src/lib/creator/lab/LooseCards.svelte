<!-- Cards let loose, under the mouse: drag to move, the corner sizes, the knob above turns. Edges and middles catch each other; Ctrl lets go. -->
<svelte:window onpointerdowncapture={press} onpointermove={move} onpointerup={drop} onpointercancel={() => stop(true)} onclickcapture={swallow} onkeydowncapture={keys} onscrollcapture={() => { if (!drag) found = opened(); }} />
{#if found}
    {@const { x, y, width, height, turn } = found}
    <div class="around" style:left={x - width / 2 + 'px'} style:top={y - height / 2 + 'px'} style:width={width + 'px'} style:height={height + 'px'} style:rotate={turn + 'deg'}>
        <button class="grab" aria-label="Move" title="Move" onpointerdown={(e) => begin(e, 'move')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg></button>
        <button class="turn" aria-label="Turn" title="Turn; Shift: by 15°" onpointerdown={(e) => begin(e, 'turn')}></button>
        <button class="side" aria-label="Width" title="Width" onpointerdown={(e) => begin(e, 'width')}></button>
        <button class="corner" aria-label="Size" title="Size, with its text" onpointerdown={(e) => begin(e, 'size')}></button>
    </div>
{/if}
{#if floor}
    <button class="floor" aria-label="Height of the row" title="Height of the row" style:left={floor.x + 'px'} style:top={floor.y + 'px'} onpointerdown={(e) => begin(e, 'floor')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M12 3v5M12 21v-5M9 6l3-3 3 3M9 18l3 3 3-3"/></svg></button>
{/if}
{#each guides as [axis, at] (axis)}<i class={axis} style:left={axis === 'x' ? at + 'px' : 0} style:top={axis === 'y' ? at + 'px' : 0}></i>{/each}

<script lang="ts">
    import { choiceMap } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { freeOf, type Free } from '$lib/store/editor/free';
    import { dropStep } from '$lib/store/editor/history.svelte';
    import { tick } from 'svelte';
    import { boxOf, fieldOf, fitHeight, looseUnder } from './loose.svelte';
    import { lab } from './flags.svelte';
    import { cardThing } from '$lib/store/editor/shelf.svelte';
    import { insertChoice } from '$lib/store/editor/objects';
    import { cardEdit } from './price.svelte';
    import { isOverShelf, putOver } from './shelf-out';

    type Kind = 'move' | 'turn' | 'width' | 'size' | 'floor';
    type Found = { row: Row; choice: Choice; x: number; y: number; width: number; height: number; turn: number };
    let found = $state.raw<Found>();
    let floor = $state.raw<{ row: Row; x: number; y: number }>();
    let guides = $state.raw<['x' | 'y', number][]>([]);
    // A press becomes a drag after a few px, so a click still takes the card and a double click writes.
    let drag: { /** Ctrl when it was taken: the card stays, a copy goes. */ isCopy: boolean; kind: Kind; row: Row; choice?: Choice; from: Free; height: number; x: number; y: number; unit: number; isMoving: boolean; box?: Found; lines: { x: number[]; y: number[] } } | undefined;
    let wasDragged = false;

    // The card whose window is open keeps its frame: it can be moved from under anything.
    const opened = () => { const it = cardEdit.open; return it && freeOf(it.choice) ? measure(it.row, it.choice) : undefined; };
    $effect(() => { if (cardEdit.open && !drag) void tick().then(() => { found = opened() ?? found; }); });
    function look(el: Element): Found | undefined {
        const id = el.closest<HTMLElement>('[data-place-row] [data-card]')?.dataset.card ?? el.closest<HTMLElement>('[data-card-tools]')?.dataset.cardTools;
        const home = id === undefined ? undefined : choiceMap.get(id), choice = home?.choice as Choice | undefined;
        if (!home || !choice || !freeOf(choice)) return;
        return measure(home.row, choice);
    }
    function measure(row: Row, choice: Choice): Found | undefined {
        const box = boxOf(choice);
        if (!box) return;
        const rect = box.getBoundingClientRect();
        return { row, choice, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, width: box.offsetWidth, height: box.offsetHeight, turn: freeOf(choice)!.turn ?? 0 };
    }
    function press(e: PointerEvent) {
        const el = e.target as Element;
        wasDragged = false;
        if (e.button || !e.isPrimary || !(el instanceof Element) || el.closest('.around, .floor')) return;
        const isGrip = !!el.closest('.move-choice');
        if (!isGrip && el.closest('button, a, input, textarea, select, [contenteditable=true], .multi-choice')) return;
        const at = look(looseUnder(el, e.clientX, e.clientY) ?? el);
        if (!at) return;
        if (isGrip) e.stopPropagation(); // else the card is carried to another place in the list
        start(e, 'move', at.row, at);
    }
    function begin(e: PointerEvent, kind: Kind) {
        if (e.button) return;
        e.preventDefault();
        if (kind === 'floor') start(e, kind, floor!.row);
        else start(e, kind, found!.row, found);
    }
    function start(e: PointerEvent, kind: Kind, row: Row, box?: Found) {
        const field = fieldOf(row);
        if (!field) return;
        // Middles and edges of the row and of the other cards, in percents.
        const lines = { x: [0, 50, 100], y: [0] };
        if (kind === 'move') for (const other of row.objects) {
            const rect = other === box!.choice ? undefined : boxOf(other)?.getBoundingClientRect();
            if (!rect?.width) continue;
            lines.x.push(...[rect.left, rect.left + rect.width / 2, rect.right].map((at) => (at - field.rect.left) / field.unit));
            lines.y.push(...[rect.top, rect.top + rect.height / 2, rect.bottom].map((at) => (at - field.rect.top) / field.unit));
        }
        drag = { isCopy: kind === 'move' && lab('shelf') && (e.ctrlKey || e.metaKey), kind, row, choice: box?.choice, from: { ...(box ? $state.snapshot(freeOf(box.choice)!) as Free : { x: 0, y: 0, w: 0, text: 1 }) }, height: field.rect.height, x: e.clientX, y: e.clientY, unit: field.unit, isMoving: kind !== 'move', box, lines };
    }
    function move(e: PointerEvent) {
        if (!drag) {
            const el = e.target as Element;
            if (e.buttons || !(el instanceof Element) || el.closest('.around, .floor')) return;
            found = look(looseUnder(el, e.clientX, e.clientY) ?? el) ?? opened();
            showFloor(el);
            return;
        }
        const { kind, from, unit, choice, row, box } = drag, dx = (e.clientX - drag.x) / unit, dy = (e.clientY - drag.y) / unit;
        if (!drag.isMoving) {
            if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
            drag.isMoving = true;
            getSelection()?.removeAllRanges();
        }
        e.preventDefault();
        if (kind === 'floor') {
            row.editorFree = { height: Math.max(2, drag.height / unit + dy), isFixed: true };
            floor = { ...floor!, y: e.clientY };
            return;
        }
        const a = (from.turn ?? 0) * Math.PI / 180, wide = dx * Math.cos(a) + dy * Math.sin(a);
        const next: Free = { ...from };
        if (kind === 'move') Object.assign(next, catchLines(from.x + dx, from.y + dy, e.ctrlKey || e.metaKey));
        else if (kind === 'turn') {
            const angle = Math.atan2(e.clientY - box!.y, e.clientX - box!.x) * 180 / Math.PI + 90, step = e.shiftKey ? 15 : 1;
            next.turn = Math.round(angle / step) * step;
            if (Math.abs(((next.turn + 540) % 360) - 180) < 3) next.turn = 0;
        } else {
            next.w = Math.max(3, from.w + wide);
            if (kind === 'size') next.text = from.text * next.w / from.w;
        }
        choice!.editorFree = next;
        requestAnimationFrame(() => { if (drag) found = measure(row, choice!); });
    }
    function catchLines(x: number, y: number, isOff: boolean) {
        const { unit, from, box, lines } = drag!, high = box!.height / unit, near = 6 / unit, field = fieldOf(drag!.row)!.rect;
        const shown: typeof guides = [];
        const best = (at: number, size: number, list: number[], axis: 'x' | 'y') => {
            // A turned card is caught by its middle only.
            const own = from.turn ? [size / 2] : [0, size / 2, size];
            let found: { by: number; line: number } | undefined;
            for (const part of own) for (const line of list) { const by = line - at - part; if (Math.abs(by) < Math.min(near, Math.abs(found?.by ?? Infinity))) found = { by, line }; }
            if (!found) return at;
            shown.push([axis, (axis === 'x' ? field.left : field.top) + found.line * unit]);
            return at + found.by;
        };
        const next = isOff ? { x, y } : { x: best(x, from.w, lines.x, 'x'), y: best(y, high, lines.y, 'y') };
        guides = shown;
        return { x: Math.max(-from.w * .75, Math.min(100 - from.w * .25, next.x)), y: next.y };
    }
    function stop(isBack = false, e?: PointerEvent) {
        if (!drag) return;
        const { row, choice, isMoving, isCopy, kind, from } = drag;
        if (isBack && isMoving) void dropStep();
        else if (choice && isMoving && kind === 'move') {
            const isAway = !!e && isOverShelf(e.clientX, e.clientY), to = $state.snapshot(choice.editorFree);
            if (isAway || isCopy) choice.editorFree = from;
            if (isAway) putOver(cardThing(choice));
            else if (isCopy) insertChoice(row, choice).editorFree = to;
        }
        wasDragged = isMoving;
        drag = undefined;
        guides = [];
        if (isMoving) void fitHeight(row).then(() => { if (choice && found) found = measure(row, choice); });
    }
    const drop = (e: PointerEvent) => stop(false, e);
    // The click that ends a drag takes nothing.
    function swallow(e: MouseEvent) {
        if (!wasDragged) return;
        wasDragged = false;
        e.preventDefault();
        e.stopPropagation();
    }
    function keys(e: KeyboardEvent) {
        if (e.key !== 'Escape' || !drag) return;
        e.stopPropagation();
        stop(true);
    }
    function showFloor(el: Element) {
        const home = found?.row ?? rowOf(el), field = home?.objects.some((choice) => freeOf(choice)) ? fieldOf(home) : undefined;
        floor = home && field ? { row: home, x: field.rect.left + field.rect.width / 2, y: field.rect.bottom } : undefined;
    }
    function rowOf(el: Element) {
        const id = el.closest('.row-bg')?.querySelector<HTMLElement>('[data-card]')?.dataset.card;
        return id === undefined ? undefined : choiceMap.get(id)?.row;
    }
</script>

<style>
    .around { position:fixed; z-index:40; pointer-events:none; outline:1.5px dashed #2f8be6; outline-offset:2px; }
    button { position:absolute; padding:0; border:2px solid #fff; background:#2f8be6; box-shadow:0 1px 4px #0007; pointer-events:auto; touch-action:none; }
    button::after { content:''; position:absolute; inset:-9px; }
    .grab { left:-13px; top:-13px; display:grid; place-items:center; width:26px; height:26px; border-radius:50%; cursor:grab; }
    .turn { left:calc(50% - 7px); top:-30px; width:14px; height:14px; border-radius:50%; cursor:grab; }
    .turn::before { content:''; position:absolute; left:4px; top:12px; width:1.5px; height:14px; background:#2f8be6; }
    .side { right:-8px; top:calc(50% - 13px); width:10px; height:26px; border-radius:6px; cursor:ew-resize; }
    .corner { right:-9px; bottom:-9px; width:15px; height:15px; border-radius:4px; cursor:nwse-resize; }
    .floor { position:fixed; z-index:39; display:grid; place-items:center; width:42px; height:22px; margin:-11px 0 0 -21px; border-radius:11px; cursor:ns-resize; opacity:.75; }
    .floor:hover { opacity:1; }
    svg { width:16px; height:16px; fill:none; stroke:#fff; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    i { position:fixed; z-index:41; background:#ff3d8b; pointer-events:none; }
    .x { width:1px; height:100vh; }
    .y { height:1px; width:100vw; }
</style>
