<script lang="ts">
    import { onMount, tick } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { addChoice } from '$lib/store/editor/rows';

    let { canvas, close }: { canvas: HTMLDivElement; close: () => void } = $props();
    type Slot = {
        row: number; index: number; label: string; box: DOMRect; x: number; y: number;
        before?: HTMLElement; after?: HTMLElement; vertical?: boolean;
    };
    let slots = $state.raw<Slot[]>([]);
    let hovered = $state('');
    let available = $state(false);
    const key = (s: Slot) => [s.row, s.index, s.before?.dataset.placeChoice, s.after?.dataset.placeChoice].join('/');
    const active = $derived(slots.find(s => key(s) === hovered));

    // Measure stationary wrappers. Only the card contents move on hover.
    function measure() {
        const next: Slot[] = [];
        const bottom = window.innerHeight - 60;
        available = false;
        for (const section of canvas.querySelectorAll<HTMLElement>(':scope > [data-place-row]')) {
            const row = Number(section.dataset.placeRow);
            const data = app.rows[row];
            if (!data?.isEditModeOn || data.isGroupRow || data.isResultRow || section.classList.contains('row-folded')) continue;
            const area = section.getBoundingClientRect();
            if (!area.height) continue;
            available = true;
            if (area.bottom <= 0 || area.top >= bottom) continue;
            if (!data.objects.length) {
                // The blank canvas below the last row is also a natural drop target.
                if (!section.nextElementSibling) area.height = Math.max(area.height, bottom - area.top);
                next.push({ row, index: 0, label: 'Add first choice', box: area, x: area.width / 2,
                    y: (Math.max(0, area.top) + Math.min(bottom, area.bottom)) / 2 - area.top });
                continue;
            }
            const cards = Array.from(section.querySelectorAll<HTMLElement>('[data-place-choice]'),
                el => ({ el, rect: el.getBoundingClientRect() }));
            // A wrapped line has two independent edges, even when both map to the same index.
            for (let start = 0, end; start < cards.length; start = end) {
                const first = cards[start].rect;
                end = start + 1;
                while (end < cards.length && Math.abs(cards[end].rect.top - first.top) < 1) end++;
                const top = Math.max(0, first.top);
                const base = Math.min(bottom, first.bottom);
                if (base <= top) continue;
                const vertical = end === start + 1 && first.width > area.width * .9;
                for (let i = start; i <= end; i++) {
                    const left = i > start ? cards[i-1] : undefined;
                    const right = i < end ? cards[i] : undefined;
                    const from = left ? left.rect.left + left.rect.width / 2 : area.left;
                    const to = right ? right.rect.left + right.rect.width / 2 : area.right;
                    const middle = (top + base) / 2;
                    const box = vertical
                        ? new DOMRect(area.left, left ? middle : top, area.width, (base - top) / 2)
                        : new DOMRect(from, top, to - from, base - top);
                    const seam = left && right ? (left.rect.right + right.rect.left) / 2 : left ? left.rect.right : first.left;
                    const pad = Math.min(84, box.width / 2);
                    const x = vertical ? box.width / 2 : Math.max(pad, Math.min(box.width - pad, seam - box.left));
                    next.push({ row, index:i, box, x, y:vertical ? box.height / 2 : Math.min(96, box.height / 2), vertical, before:left?.el, after:right?.el,
                        label: left ? 'After choice ' + i : 'Before choice ' + (i + 1) });
                }
            }
        }
        slots = next;
    }

    onMount(() => {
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
        if (!slot) return;
        const { before, after, vertical } = slot;
        before?.setAttribute('data-nudge', vertical ? 'up' : 'left');
        after?.setAttribute('data-nudge', vertical ? 'down' : 'right');
        return () => {
            before?.removeAttribute('data-nudge');
            after?.removeAttribute('data-nudge');
        };
    });

    async function insert(slot: Slot) {
        close();
        addChoice(app.rows[slot.row], slot.index);
        await tick();
        const card = canvas.querySelector(`[data-place-row="${slot.row}"] [data-place-choice="${slot.index}"]`);
        card?.scrollIntoView({ block:'nearest' });
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            card?.animate([{ opacity:.55, transform:'translateY(7px)' }, { opacity:1, transform:'none' }],
                { duration:190, easing:'ease-out' });
        }
    }
</script>

<div class="veil"></div>
{#each slots as slot (key(slot))}
    {@const empty = !slot.before && !slot.after}
    <button class="slot" class:empty class:active={slot === active} aria-label={slot.label + ' in row ' + (slot.row+1)}
        style:left={slot.box.left+'px'} style:top={slot.box.top+'px'} style:width={slot.box.width+'px'} style:height={slot.box.height+'px'}
        onpointerenter={() => hovered = key(slot)} onpointerleave={() => hovered = ''}
        onfocus={() => hovered = key(slot)} onblur={() => hovered = ''}
        ondragover={e => { e.preventDefault(); hovered = key(slot); }}
        ondrop={e => { e.preventDefault(); insert(slot); }} onclick={() => insert(slot)}>
        <span class="ghost" style:left={slot.x+'px'} style:top={slot.y+'px'}>
            <svg viewBox="0 0 32 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <rect x="3" y="3" width="26" height="24" rx="4"/><path d="M4 9h24M16 13v10m-5-5h10"/>
            </svg>
            <span>{slot.label}</span>
            {#if empty}<small>Row {slot.row+1}</small>{/if}
        </span>
    </button>
{/each}
<div class="hint">
    <span>{active ? 'Click anywhere in the highlighted area' : (slots.length ? 'Choose where to add a card' : available ? 'Scroll to the cards' : 'Open a row for editing first')}</span>
    <button aria-label="Cancel placement" onclick={close}>Esc ×</button>
</div>

<style>
    .veil, .slot { position:fixed; z-index:60; }
    .veil { inset:0; background:#20232e40; }
    .slot { z-index:61; border:none; padding:0; background:transparent; color:var(--ink); cursor:pointer; }
    .slot.active { background:#becfe73b; box-shadow:inset 0 0 0 2px #bed1ec99; border-radius:10px; }
    .slot { container-type:inline-size; }
    @container (max-width:110px) {
        .ghost > span { font-size:12px; }
    }
    .ghost, .hint {
        background:var(--input); color:var(--ink); box-shadow:0 3px 16px #15182233;
        display:flex; align-items:center; font:500 14px/1.35 system-ui; border-radius:10px; pointer-events:none;
    }
    .ghost {
        position:absolute; transform:translate(-50%,-50%); width:min(134px,94%); height:min(88px,95%);
        flex-direction:column; justify-content:center; gap:7px; outline:1.5px dashed #858998;
        outline-offset:-5px; overflow:hidden; padding:6px;
    }
    .ghost svg { width:30px; height:30px; flex-shrink:0; }
    .empty .ghost { width:min(340px,88%); height:min(156px,94%); font-size:18px; }
    small { font-size:13px; opacity:.75; }
    .active .ghost, .slot:focus-visible .ghost {
        outline:2px solid currentColor; background:var(--action); color:white; box-shadow:0 6px 22px #15182244;
    }
    .hint { position:fixed; z-index:63; top:10px; left:50%; transform:translateX(-50%); width:max-content; max-width:90vw; padding:5px 6px 5px 16px; gap:14px; }
    .hint button { background:#8882; color:inherit; border:none; border-radius:6px; padding:7px 10px; white-space:nowrap; pointer-events:auto; }
    @media (prefers-reduced-motion:no-preference) {
        .slot { transition:background-color .12s, box-shadow .12s; }
        .ghost { transition:scale .15s ease-out, background-color .12s, color .12s; transform-origin:0 0; animation:appear .15s ease-out; }
        .active .ghost { scale:1.04; }
        @keyframes appear { from { opacity:0; scale:.94; } }
        :global([data-place-choice] > .container-fluid) { transition:translate .16s ease-out; }
        :global([data-place-choice][data-nudge=left] > .container-fluid) { translate:-12px 0; }
        :global([data-place-choice][data-nudge=right] > .container-fluid) { translate:12px 0; }
        :global([data-place-choice][data-nudge=up] > .container-fluid) { translate:0 -10px; }
        :global([data-place-choice][data-nudge=down] > .container-fluid) { translate:0 10px; }
    }
</style>
