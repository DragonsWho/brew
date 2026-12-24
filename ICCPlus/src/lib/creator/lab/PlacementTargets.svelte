<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { onMount } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { lab } from './flags.svelte';
    import { isTouch } from './phone.svelte';
    import { finishPlacement, showPlacement } from './placement-motion';
    import { addChoice, moveChoice, moveRow } from '$lib/store/editor/rows';

    let { canvas, close, moving, drag, placeRow, placeCard, title, says, skip, ontoCard }: {
        canvas: HTMLDivElement;
        close: () => void;
        moving?: { row: number; index?: number };
        drag?: { x:number; y:number };
        placeRow?: (index: number) => void;
        /** What goes there in place of a new card. */
        placeCard?: (row: Row, index: number) => void;
        /** Its name, and what to do with it. */
        title?: string; says?: string;
        /** It can also be dropped on the middle of a card, but this one. */
        ontoCard?: (card: Choice, x: number, y: number) => void; skip?: string;
    } = $props();
    const isCalm = lab('calm-places') && !isTouch();
    const WORDS = 84; // half of a label
    const source = $derived(moving?.index === undefined ? undefined : app.rows[moving.row]?.objects[moving.index]);
    let lifted = $state<HTMLDivElement>();
    const cardTitle = $derived(title ?? (source?.title?.replace(/<[^>]*>/g, '').trim() || (moving ? t('Untitled choice') : t('New choice'))));
    const selected = $derived(source?.isActive || source?.addons.some(a => a.isSelectable && a.isActive));
    const instruction = $derived(says ?? (placeRow ? (moving ? t('Choose where to move the row') : t('Choose where to insert a row')) : moving ? selected ? t('Move within this row. Deselect first to change rows.') : t('Choose where to move the card') : t('Choose where to add a card')));
    type Slot = {
        row: number; index: number; label: string; box: DOMRect; x: number; y: number;
        before?: HTMLElement; after?: HTMLElement; vertical?: boolean; onto?: Choice;
    };
    let slots = $state.raw<Slot[]>([]), spots = $state.raw<Slot[]>([]); // between the cards; on them
    let hovered = $state('');
    let available = $state(false);
    const unchanged = (s: Slot) => moving && moving.row === s.row && s.index === (moving.index ?? moving.row);
    const nameOf = (el?: HTMLElement) => el?.dataset.placeChoice ?? el?.dataset.card;
    const key = (s: Slot) => s.onto ? 'onto ' + s.onto.id : [s.row, s.index, nameOf(s.before), nameOf(s.after)].join('/');
    function hit(x:number, y:number) {
        return [...spots, ...slots].find(({ box }) => x >= box.left && x < box.right && y >= box.top && y < box.bottom);
    }
    const active = $derived(drag ? hit(drag.x, drag.y) : [...spots, ...slots].find(s => key(s) === hovered));

    export function drop(x:number, y:number) {
        measure();
        const slot = hit(x, y);
        if (slot) insert(slot);
    }

    // Split tall rows within the viewport so both ends are reachable without scrolling.
    // Adjacent halves that point to the same gap share a single target.
    function rowSlots(bottom: number) {
        const next: Slot[] = [];
        const sections = canvas.querySelectorAll<HTMLElement>(':scope > [data-place-row]');
        for (const section of sections) {
            const row = Number(section.dataset.placeRow);
            const rect = section.getBoundingClientRect();
            if (!rect.height || rect.bottom <= 0 || rect.top >= bottom) continue;
            const top = Math.max(0, rect.top);
            const base = Math.min(bottom, rect.bottom);
            if (moving?.row === row) {
                next.push({ row, index:row, label:t('Current position'), before:section, vertical:true,
                    box:new DOMRect(rect.left, top, rect.width, base-top), x:rect.width / 2, y:(base-top)/2 });
                continue;
            }
            // Adjacent rows accept a drop across their full height to swap places.
            const mid = moving?.row === row - 1 ? top : moving?.row === row + 1 ? base : (top + base) / 2;
            const prev = next.at(-1);
            if (mid > top && prev && prev.index === row && prev.box.left === rect.left && Math.abs(prev.box.bottom - top) < 1) {
                prev.box.height = mid - prev.box.top;
                prev.y = Math.min(prev.box.height - 24, Math.max(24, top - prev.box.top));
                prev.after = section;
            } else if (mid > top) {
                next.push({ row, index:row, label:t('Before row {}', row+1), after:section, vertical:true,
                    box:new DOMRect(rect.left, top, rect.width, mid-top), x:rect.width / 2, y:(mid-top)/2 });
            }
            const end = row === app.rows.length - 1 ? bottom : base;
            if (end > mid) next.push({ row, index:row+1, label:t('After row {}', row+1), before:section, vertical:true,
                box:new DOMRect(rect.left, mid, rect.width, end-mid), x:rect.width / 2, y:(end-mid)/2 });
        }
        if (!sections.length) next.push({ row:0, index:0, label:t('Add first row'),
            box:new DOMRect(0, 0, window.innerWidth, bottom), x:window.innerWidth/2, y:bottom/2 });
        return next;
    }

    // Measure stationary wrappers. Only the card contents move on hover.
    function measure() {
        const next: Slot[] = [], middles: Slot[] = [];
        const bar = canvas.closest('.s-main')?.querySelector('.pointBar')?.getBoundingClientRect();
        const bottom = bar && bar.bottom >= innerHeight - 1 ? bar.top : innerHeight;
        if (placeRow) {
            slots = rowSlots(bottom);
            return;
        }
        available = false;
        for (const section of canvas.querySelectorAll<HTMLElement>(':scope > [data-place-row]')) {
            const row = Number(section.dataset.placeRow);
            const data = app.rows[row];
            if (moving && selected && moving.row !== row) continue;
            if (!data || data.isGroupRow || data.isResultRow || section.classList.contains('row-folded')) continue;
            const area = section.getBoundingClientRect();
            if (!area.height) continue;
            available = true;
            if (area.bottom <= 0 || area.top >= bottom) continue;
            if (!data.objects.length) {
                // The blank canvas below the last row is also a natural drop target.
                if (!section.nextElementSibling) area.height = Math.max(area.height, bottom - area.top);
                const top = Math.max(0, area.top);
                const height = Math.min(bottom, area.bottom) - top;
                next.push({ row, index: 0, label: moving ? t('Move to empty row') : t('Add first choice'),
                    box:new DOMRect(area.left, top, area.width, height), x:area.width / 2, y:height / 2 });
                continue;
            }
            // Open for editing: the forms. Otherwise the cards as the player sees them; some may be hidden, so each knows its place.
            const cards = Array.from(section.querySelectorAll<HTMLElement>(data.isEditModeOn ? '[data-place-choice]' : '[data-card]'), el => ({
                el, rect: el.getBoundingClientRect(),
                at: data.isEditModeOn ? Number(el.dataset.placeChoice) : data.objects.findIndex((choice) => choice.id === el.dataset.card),
            })).filter(({ rect, at }) => rect.height && at >= 0);
            if (ontoCard && !data.isEditModeOn) for (const { rect, at } of cards) {
                const onto = data.objects[at], top = Math.max(0, rect.top), high = Math.min(bottom, rect.bottom) - top;
                if (high < 40 || onto.id === skip) continue;
                middles.push({ row, index: at, onto, label: t('Requirement of this card'), ...(isTouch() ? { box: new DOMRect(rect.right - 54, top, 50, high), x: 25, y: high / 2 } : { box: new DOMRect(rect.left + rect.width * .27, top + high * .25, rect.width * .46, high * .5), x: rect.width * .23, y: high * .25 }) });
            }
            // A wrapped line has two independent edges, even when both map to the same index.
            for (let start = 0, end; start < cards.length; start = end) {
                const first = cards[start].rect;
                end = start + 1;
                while (end < cards.length && Math.abs(cards[end].rect.top - first.top) < 1) end++;
                // On the page the whole row takes the card: its heading above the first line, the room below the last.
                const isWhole = !data.isEditModeOn;
                const top = Math.max(0, isWhole && !start ? area.top : first.top);
                const base = Math.min(bottom, isWhole && end === cards.length ? area.bottom : first.bottom);
                const shown = Math.max(0, first.top - top), tall = Math.min(bottom, first.bottom) - Math.max(top, first.top); // the cards in that box
                if (base <= top) continue;
                const vertical = end === start + 1 && first.width > area.width * .9;
                // Both gaps beside the source leave the order unchanged. Show one origin
                // and let a drop anywhere on an adjacent card swap the pair.
                const place = moving?.row === row ? cards.findIndex(({ at }) => at === moving.index) : -1;
                const origin = place < 0 ? undefined : place;
                if (origin !== undefined && origin >= start && origin < end) {
                    const card = cards[origin];
                    next.push({ row, index:card.at, before:card.el, label:t('Current position'),
                        box:new DOMRect(card.rect.left, top, card.rect.width, base-top),
                        x:card.rect.width/2, y:Math.min(96, (base-top)/2) });
                }
                for (let i = start; i <= end; i++) {
                    if (origin === i || origin === i - 1) continue;
                    const left = i > start ? cards[i-1] : undefined;
                    const right = i < end ? cards[i] : undefined;
                    const index = right ? right.at : left!.at + 1;
                    const from = left ? left.rect.left + (origin === i-2 ? 0 : left.rect.width / 2) : area.left;
                    const to = right ? (origin === i+1 ? right.rect.right : right.rect.left + right.rect.width / 2) : area.right;
                    const middle = top + shown + tall / 2;
                    const fullHeight = vertical && (origin === i-2 || origin === i+1);
                    const box = fullHeight ? new DOMRect(area.left, top, area.width, base-top) : vertical
                        ? new DOMRect(area.left, left ? middle : top, area.width, left ? base - middle : middle - top)
                        : new DOMRect(from, top, to - from, base - top);
                    // One card under another: the end of that line and the beginning of this one are the same gap.
                    const above = next.at(-1);
                    if (vertical && !left && above?.vertical && above.row === row && above.index === index && above.before && !above.after) {
                        above.y = (above.before.getBoundingClientRect().bottom + first.top) / 2 - above.box.top;
                        above.box.height = box.bottom - above.box.top;
                        above.after = right!.el;
                        above.label = t('Between {} and {}', index, index + 1);
                        continue;
                    }
                    const seam = left && right ? (left.rect.right + right.rect.left) / 2 : left ? left.rect.right : first.left;
                    const pad = Math.min(isCalm ? 14 : WORDS, box.width / 2);
                    const x = vertical ? box.width / 2 : Math.max(pad, Math.min(box.width - pad, seam - box.left));
                    next.push({ row, index, box, x, y:vertical ? (left ? tall / 4 : shown + tall / 4) : shown + Math.min(96, tall / 2), vertical, before:left?.el, after:right?.el,
                        label: left ? t('After choice {}', left.at + 1) : t('Before choice {}', index + 1) });
                }
            }
        }
        slots = next;
        spots = middles;
    }

    onMount(() => {
        finishPlacement();
        let frame = 0;
        function schedule() {
            if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
        }
        const observer = new ResizeObserver(schedule);
        observer.observe(canvas);
        window.addEventListener('scroll', schedule, true);
        window.addEventListener('resize', schedule);
        measure();
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule, true);
            window.removeEventListener('resize', schedule);
        };
    });

    $effect(() => {
        const slot = active;
        if (!slot || unchanged(slot)) return;
        const { before, after, vertical } = slot;
        before?.setAttribute('data-nudge', vertical ? 'up' : 'left');
        after?.setAttribute('data-nudge', vertical ? 'down' : 'right');
        return () => {
            before?.removeAttribute('data-nudge');
            after?.removeAttribute('data-nudge');
        };
    });

    function insert(slot: Slot) {
        const liftedBox = lifted?.getBoundingClientRect();
        const pickup = liftedBox ? { x: liftedBox.left + liftedBox.width / 2, y: liftedBox.top + liftedBox.height / 2 } : undefined;
        if (slot.onto) {
            const act = ontoCard, { onto, box } = slot, at = drag ?? { x: box.left + box.width / 2, y: box.top + box.height / 2 };
            close();
            return act?.(onto, at.x, at.y);
        }
        const origin = moving;
        const rowAction = placeRow, cardAction = placeCard; // gone after close()
        close();
        if (rowAction) {
            if (origin) {
                const index = moveRow(origin.row, slot.index);
                if (index !== undefined) showPlacement(index);
            } else {
                rowAction(slot.index);
                showPlacement(slot.index);
            }
        } else if (origin?.index !== undefined) {
            const index = moveChoice(app.rows[origin.row], origin.index, app.rows[slot.row], slot.index);
            if (index !== undefined) showPlacement(slot.row, index, pickup);
        } else {
            const row = app.rows[slot.row];
            if (cardAction) {
                cardAction(row, slot.index);
                void showPlacement(slot.row, slot.index, pickup);
                return;
            }
            addChoice(row, slot.index);
            const { id } = row.objects[slot.index];
            // On the page itself the next thing is its title.
            showPlacement(slot.row, slot.index, pickup).then(() => {
                if (!row.isEditModeOn) document.querySelector(`[data-card="${CSS.escape(id)}"] h3 > .in-place`)?.dispatchEvent(new Event('write'));
            });
        }
    }
</script>

<div class="veil" class:calm={isCalm} class:dragging={!!drag}></div>
{#each [...slots, ...spots] as slot (key(slot))}
    {@const empty = !placeRow && !slot.before && !slot.after && !slot.onto}
    {@const same = unchanged(slot)}
    {@const label = slot.label}
    <button class="slot" class:onto={!!slot.onto} class:empty class:row-slot={!!placeRow} class:same class:active={slot === active}
        aria-label={placeRow ? label : `${label} in row ${slot.row + 1}`}
        style:left={slot.box.left+'px'} style:top={slot.box.top+'px'} style:width={slot.box.width+'px'} style:height={slot.box.height+'px'}
        onpointerenter={() => hovered = key(slot)} onpointerleave={() => hovered = ''}
        onfocus={() => hovered = key(slot)} onblur={() => hovered = ''}
        onclick={() => insert(slot)}>
        {#if slot.box.height >= 38 && slot.box.width >= 36}
        <span class="ghost" class:short={slot.box.height < 86}
            style:left={(slot === active ? Math.max(Math.min(WORDS, slot.box.width / 2), Math.min(slot.box.width - Math.min(WORDS, slot.box.width / 2), slot.x)) : slot.x)+'px'} style:top={Math.max(19, Math.min(slot.box.height - 19, slot.y))+'px'}>
            <svg viewBox="0 0 32 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                {#if slot.onto}
                    <path d="M5 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0M15 15h13v5M23 15v4"/>
                {:else if isCalm && slot !== active && !empty && !same}
                    <path d="M16 6v18M7 15h18" stroke-width="3"/>
                {:else if placeRow && !moving}
                    <rect x="2" y="3" width="28" height="11" rx="2"/><path d="M3 22h12m8-5v10m-5-5h10"/>
                {:else if moving}
                    <path d="M3 15h26M8 10l-5 5 5 5m16-10 5 5-5 5M16 2v26M11 7l5-5 5 5M11 23l5 5 5-5"/>
                {:else}
                    <rect x="3" y="3" width="26" height="24" rx="4"/><path d="M4 9h24M16 13v10m-5-5h10"/>
                {/if}
            </svg>
            <span>{label}</span>
            {#if empty}<small>Row {slot.row+1}</small>{/if}
        </span>
        {/if}
    </button>
{/each}
{#if drag && !placeRow}
    <div class="lifted" bind:this={lifted} aria-hidden="true"
        style:left={Math.max(78, Math.min(innerWidth - 78, drag.x))+'px'} style:top={Math.max(100, drag.y)+'px'}>
        <span>{cardTitle}</span>
        <div class="paper"></div>
    </div>
{/if}
<div class="hint">
    <span>{active && unchanged(active) ? 'Already here' : active ? (placeRow || active.onto ? active.label : `Row ${active.row + 1} · ${active.label}`) :
        slots.length || placeRow ? instruction : available ? 'Scroll to the cards' : 'Open a row first'}</span>
    <button aria-label="Cancel placement" onclick={close}><kbd>Esc</kbd> ×</button>
</div>

<style>
    .lifted {
        position:fixed; z-index:64; pointer-events:none; width:144px;
        transform:translate(-50%, -115%) rotate(-2deg); border-radius:8px;
        color:var(--ink); background:var(--panel); overflow:hidden;
        box-shadow:0 14px 32px #10152645, 0 2px 6px #10152625;
    }
    .lifted span { display:block; padding:7px 12px; background:var(--header); font:600 13px/1.4 system-ui; white-space:nowrap; text-overflow:ellipsis; overflow:hidden; }
    .paper { margin:11px 12px 14px; height:22px; background:linear-gradient(currentColor,currentColor) 0 0 / 100% 3px, linear-gradient(currentColor,currentColor) 0 9px / 82% 3px, linear-gradient(currentColor,currentColor) 0 18px / 55% 3px; background-repeat:no-repeat; opacity:.23; }
    .veil, .slot { position:fixed; z-index:60; }
    .veil { inset:0; background:#20232e40; }
    .slot { z-index:61; border:none; padding:0; background:transparent; color:var(--ink); cursor:pointer; }
    .dragging, .dragging ~ .slot { cursor:grabbing; }
    .slot { container-type:inline-size; }
    .ghost, .hint {
        background:var(--input); color:var(--ink); box-shadow:0 2px 8px #15182233;
        display:flex; align-items:center; font:500 13px/1.3 system-ui; border-radius:9px; pointer-events:none;
    }
    .ghost {
        position:absolute; transform:translate(-50%,-50%); max-width:95%; width:max-content;
        height:34px; padding:0 10px; justify-content:center; gap:6px;
        border:1px solid #85899899; white-space:nowrap;
    }
    .ghost svg { width:18px; height:18px; flex-shrink:0; }
    .slot.same .ghost { background:var(--panel); }
    .row-slot .ghost:not(.short) { min-width:min(190px,90%); height:40px; }
    .empty .ghost:not(.short) { width:min(290px,88%); height:70px; font-size:16px; }
    small { font-size:12px; opacity:.75; }
    .active:not(.same) .ghost, .slot:focus-visible .ghost {
        background:var(--action); color:white; border-color:#ffffffa0;
        box-shadow:0 0 0 4px #45495535, 0 4px 12px #15182240;
    }
    @container (max-width:146px) {
        .ghost > span { display:none; }
    }
    .hint { position:fixed; z-index:63; top:calc(var(--bar, 0px) + var(--bar-hint, 0px) + var(--room-top, 0px) + 10px); left:50%; transform:translateX(-50%); width:max-content; max-width:90vw; padding:5px 6px 5px 16px; gap:14px; }
    @media (hover:hover) { .slot.onto:not(.active) { opacity:0; } }
    @media (hover:none) { .slot.onto .ghost { width:42px; padding:0; background:#2f6fd0; color:#fff; } .slot.onto .ghost > span { display:none; } }
    .slot.onto.active { background:#2f6fd033; box-shadow:0 0 0 3px #2f6fd0; border-radius:12px; }
    .slot.onto.active .ghost { left:50% !important; background:#2f6fd0; }
    /* calm-places: a small plus where something can go, the words only under the mouse. */
    .calm { background:#20232e24; }
    @media (hover:hover) {
        .calm ~ .slot:not(.active, .same, .empty) .ghost { min-width:0; width:26px; height:26px; padding:0; border-radius:50%; opacity:.75; }
        .calm ~ .slot:not(.active, .same, .empty) .ghost > span { display:none; }
    }
    kbd { font:inherit; }
    @media (max-width:650px) { kbd { display:none; } }
    /* A finger that misses a label must not put the card somewhere. */
    @media (hover:none) { .slot { pointer-events:none; } .ghost { pointer-events:auto; height:38px; } }
    .hint button { background:#8882; color:inherit; border:none; border-radius:6px; padding:7px 10px; white-space:nowrap; pointer-events:auto; }
    @media (prefers-reduced-motion:no-preference) {
        .ghost { transition:scale .15s ease-out, background-color .12s, color .12s; transform-origin:0 0; animation:appear .15s ease-out; }
        .active:not(.same) .ghost { scale:1.04; }
        @keyframes appear { from { opacity:0; scale:.94; } }
        .lifted { animation:pickup .18s ease-out; }
        @keyframes pickup { from { opacity:.4; transform:translate(-50%,-85%) scale(.82); } }
        :global([data-place-choice] > .container-fluid) { transition:translate .16s ease-out; }
        :global(.studio-main [data-card][data-nudge]) { transition:translate .16s ease-out; }
        :global([data-card][data-nudge=left]) { translate:-8px 0; }
        :global([data-card][data-nudge=right]) { translate:8px 0; }
        :global([data-card][data-nudge=up]) { translate:0 -8px; }
        :global([data-card][data-nudge=down]) { translate:0 8px; }
        :global([data-place-choice][data-nudge=left] > .container-fluid) { translate:-12px 0; }
        :global([data-place-choice][data-nudge=right] > .container-fluid) { translate:12px 0; }
        :global([data-place-choice][data-nudge=up] > .container-fluid) { translate:0 -10px; }
        :global([data-place-choice][data-nudge=down] > .container-fluid) { translate:0 10px; }
    }
</style>
