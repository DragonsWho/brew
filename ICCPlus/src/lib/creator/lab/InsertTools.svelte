<script lang="ts">
    import { untrack } from 'svelte';
    import PlacementTargets from './PlacementTargets.svelte';
    import { app, choiceMap, pointTypeMap } from '$core/store/state/app.svelte';
    import type { Choice, Score } from '$core/store/types';
    import { canReprice, putPrice } from '$lib/store/editor/objects';
    import { history, redo, undo } from '$lib/store/editor/history.svelte';
    import { lab } from './flags.svelte';
    import { paint } from './paint.svelte';
    import { price, putInPocket, stampOn } from './price.svelte';
    import { pasteRow } from '$lib/store/editor/rows';
    import { onlyOneKey, setOnlyOne, syncOnlyOnes } from '$lib/store/editor/only-one';
    import { addGroup, canStamp, has, nameOf, toggle, type Stamp } from '$lib/store/editor/stamps';
    import { reqSentence } from './req-sentence';

    let { canvas, insertRow }: { canvas: HTMLDivElement; insertRow: (index: number) => void } = $props();
    type Mode = 'row' | 'choice' | 'paste' | 'pasteRow' | 'price' | 'pocket' | 'stamp';
    type Target = { row: number; choice?: number; card?: Choice; any?: Choice; label: string; rect: DOMRect; isPocket?: boolean };
    let mode = $state<Mode>();
    type Origin = { row: number; index?: number };
    let moving = $state<Origin>();
    let targets = $state<ReturnType<typeof PlacementTargets> | undefined>();
    let drag = $state<{ x:number; y:number }>();
    let press: { id:number; x:number; y:number; tool:Mode; origin?:Origin } | undefined;
    let clipboard = $state(false);
    // Which points a dragged price is in; the tag of the palette takes those used last.
    let pointId: string | undefined;
    // A price the player does not see, taken to the pocket of its card or back.
    let hidden: { choice: Choice; score: Score } | undefined;
    let hiddenText = $state('');
    let stamp = $state<Stamp>();
    const dragged = $derived(mode === 'pocket' ? hiddenText : mode === 'stamp' && stamp ? nameOf(stamp) : mode === 'price' ? (pointTypeMap.get(pointId ?? '') ?? app.pointTypes[0])?.name || 'Points' : '');
    let marks = $state(false); // the list of what can be put on cards is open
    let newGroup = $state('');
    $effect(() => { void onlyOneKey(); untrack(syncOnlyOnes); });
    let target = $state<Target>();
    let isOpen = $state(false); // the sheet with the tools, on a phone
    let pointer: { x: number; y: number } | undefined;

    function select(next?: Mode) {
        mode = mode === next ? undefined : next;
        moving = undefined;
        if (press && canvas.hasPointerCapture(press.id)) canvas.releasePointerCapture(press.id);
        press = drag = undefined;
        target = pointer = hidden = price.moving = undefined;
        clipboard = marks = isOpen = false;
    }
    function pickStamp(next: Stamp) {
        select('stamp');
        stamp = next;
    }
    $effect(() => {
        if (!stampOn.ask) return;
        const next = stampOn.ask;
        stampOn.ask = undefined;
        untrack(() => pickStamp(next));
    });
    const stampOf = (text = ''): Stamp => text === 'many' || text === 'info' ? { kind: text } : { kind: 'group', id: text.slice(6) };

    function grip(e: MouseEvent) {
        const el = e.target instanceof Element && e.target.closest('.move-choice, .move-row');
        if (!el || !canvas.contains(el)) return;
        const source = el.closest<HTMLElement>('[data-place-row]');
        if (source && el.classList.contains('move-row')) return { row:Number(source.dataset.placeRow) };
        const card = el.closest<HTMLElement>('[data-place-choice]');
        if (source && card) return { row:Number(source.dataset.placeRow), index:Number(card.dataset.placeChoice) };
        const id = el.closest<HTMLElement>('[data-card-tools]')?.dataset.cardTools;
        if (source && id) return { row:Number(source.dataset.placeRow), index:app.rows[Number(source.dataset.placeRow)].objects.findIndex((choice) => choice.id === id) };
    }

    function pressTool(e: PointerEvent) {
        if (!e.isPrimary || e.button !== 0) return;
        const origin = grip(e);
        const tool = origin ? (origin.index === undefined ? 'row' : 'choice') : e.target instanceof Element && e.target.closest<HTMLElement>('[data-drag-tool]')?.dataset.dragTool;
        if (tool === 'row' || tool === 'choice' || tool === 'paste' || tool === 'price' || tool === 'pocket' || tool === 'stamp') {
            if (tool === 'stamp') stamp = stampOf((e.target as Element).closest<HTMLElement>('[data-stamp]')?.dataset.stamp);
            if (tool === 'pocket') {
                const el = (e.target as Element).closest<HTMLElement>('[data-score]')!;
                const choice = choiceMap.get(el.closest<HTMLElement>('[data-card]')?.dataset.card ?? '')?.choice as Choice | undefined;
                const score = choice?.scores[Number(el.dataset.score)];
                if (!choice || !score) return;
                hidden = { choice, score };
                hiddenText = el.textContent!.trim();
            }
            if (tool === 'price') pointId = (e.target as Element).closest<HTMLElement>('[data-price-point]')?.dataset.pricePoint ?? price.lastPoint;
            press = { id:e.pointerId, x:e.clientX, y:e.clientY, tool, origin };
        }
    }

    // Capture only after the threshold so a click still starts two-step placement.
    function move(e: PointerEvent) {
        if (!press || e.pointerId !== press.id) return;
        if (!drag) {
            if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return;
            canvas.setPointerCapture(press.id);
            mode = press.tool;
            moving = press.origin;
            if (mode === 'pocket') {
                price.open = undefined;
                price.moving = hidden?.choice;
            }
            clipboard = marks = isOpen = false;
        }
        drag = { x:e.clientX, y:e.clientY };
        if (mode === 'paste' || mode === 'price' || mode === 'pocket' || mode === 'stamp') aim(e);
    }

    function release(e: PointerEvent) {
        if (!press || e.pointerId !== press.id) return;
        press = undefined;
        if (!drag) return;
        if (mode === 'paste' || mode === 'price' || mode === 'pocket' || mode === 'stamp') place(e);
        else targets?.drop(e.clientX, e.clientY);
        if (drag) select();
    }

    $effect(() => {
        const root = canvas;
        function click(e: MouseEvent) {
            const origin = grip(e);
            if (!origin) return;
            select(origin.index === undefined ? 'row' : 'choice');
            moving = origin;
        }
        root.addEventListener('click', click);
        return () => root.removeEventListener('click', click);
    });

    // Keep scrolling without requiring repeated pointer events. Leave wheel and
    // touchpad scrolling to the browser, including when the pointer is captured.
    const atEdge = $derived(drag && Math.min(drag.y, innerHeight - drag.y) < Math.min(112, innerHeight / 5));
    $effect(() => {
        if (!atEdge) return;
        let last = performance.now();
        let frame = requestAnimationFrame(scroll);
        function scroll(now: number) {
            if (!drag) return;
            const edge = Math.min(112, innerHeight / 5);
            const distance = Math.max(0, Math.min(drag.y, innerHeight - drag.y));
            const speed = 1.25 * (1 - distance / edge) ** 2;
            const step = Math.max(1, speed * Math.min(40, now - last));
            last = now;
            window.scrollBy({ top: drag.y < edge ? -step : step, behavior:'instant' });
            frame = requestAnimationFrame(scroll);
        }
        return () => cancelAnimationFrame(frame);
    });

    function locate(x: number, y: number): Target | undefined {
        const elements = document.elementsFromPoint(x, y);
        if (mode === 'price') return locateCard(elements);
        if (mode === 'stamp') {
            const hit = locateCard(elements), card = hit?.any;
            if (!hit || !card || !stamp) return;
            const isFree = canStamp(stamp, card);
            return { ...hit, card: isFree ? card : undefined, label: !isFree ? 'Deselect this choice first' : has(stamp, card) ? `Take off: ${nameOf(stamp)}` : `Put on: ${nameOf(stamp)}` };
        }
        if (mode === 'pocket') return locatePocket(elements);
        const section = elements.find(el => el.hasAttribute('data-place-row'));
        if (!section || !canvas.contains(section)) return;
        const row = Number(section.getAttribute('data-place-row'));
        const data = app.rows[row];
        if (section.classList.contains('row-folded')) return;
        const card = elements.find(el => el.matches('[data-place-choice], [data-card]')) as HTMLElement | undefined;
        const at = card && (card.dataset.card === undefined ? Number(card.dataset.placeChoice) : data.objects.findIndex((x) => x.id === card.dataset.card));
        const index = at === -1 ? undefined : at;
        return { row, choice: index, label: index === undefined ? 'Apply to row ' + (row + 1) : 'Apply to choice ' + (index + 1),
            rect: (card ?? section.querySelector('.studio-row-form') ?? section).getBoundingClientRect() };
    }

    // A price goes on any card, whether its row is open for editing or not.
    function locateCard(elements: Element[]): Target | undefined {
        const el = elements.find((el) => el.matches('[data-card], [data-place-choice]')) as HTMLElement | undefined;
        if (!el || !canvas.contains(el)) return;
        const row = Number(el.closest<HTMLElement>('[data-place-row]')?.dataset.placeRow);
        const card = el.dataset.card === undefined ? app.rows[row]?.objects[Number(el.dataset.placeChoice)] : choiceMap.get(el.dataset.card)?.choice as Choice;
        if (!card) return;
        return { row, any: card, card: canReprice(card) ? card : undefined, label: canReprice(card) ? 'Drop the price here' : 'Deselect this choice first', rect: el.getBoundingClientRect() };
    }

    // Only on its own card: into the pocket or out of it.
    function locatePocket(elements: Element[]): Target | undefined {
        const card = elements.find((el) => el.matches('[data-card]')) as HTMLElement | undefined;
        if (!card || !hidden || choiceMap.get(card.dataset.card!)?.choice !== hidden.choice) return;
        const pocket = elements.find((el) => el.matches('[data-pocket]'));
        return { row: 0, isPocket: !!pocket, label: pocket ? 'Put into the pocket' : 'Keep on the card', rect: (pocket ?? card).getBoundingClientRect() };
    }

    // The cards that have it.
    const marked = $derived.by(() => {
        if (mode !== 'stamp' || !stamp) return '';
        const cards = app.rows.flatMap((row) => row.objects.filter((card) => has(stamp!, card)).map((card) => `[data-card="${CSS.escape(card.id)}"]`));
        return cards.length ? `:is(${cards}){outline:3px solid #2f6fd0 !important;outline-offset:-3px}:is(${cards})::after{content:${JSON.stringify(nameOf(stamp))} !important;position:absolute !important;inset:-9px auto auto 12px !important;width:auto !important;height:auto !important;opacity:1 !important;z-index:6;padding:1px 9px;border-radius:9px;background:#2f6fd0;color:#fff;font:600 12px/17px system-ui}:is(${cards}){position:relative;overflow:visible !important}` : '';
    });
    function aim(e: MouseEvent) {
        pointer = { x: e.clientX, y: e.clientY };
        target = locate(pointer.x, pointer.y);
    }

    function refresh() {
        if ((mode === 'paste' || mode === 'price' || mode === 'stamp') && pointer) target = locate(pointer.x, pointer.y);
    }

    function place(e: MouseEvent) {
        const hit = locate(e.clientX, e.clientY);
        if (!hit) return;
        const action = mode;
        if ((action === 'price' || action === 'stamp') && !hit.card) return;
        if (action === 'stamp') {
            toggle(stamp!, hit.card!);
            if (drag) select();
            else aim(e); // the next card
            return;
        }
        if (action === 'pocket') {
            putInPocket(hidden!.score, !!hit.isPocket);
            return select();
        }
        select();
        if (action === 'price') {
            price.fresh = putPrice(hit.card!, pointId, 5);
            price.lastPoint = price.fresh.id;
            return;
        }
        const row = app.rows[hit.row];
        if (action === 'paste') {
            const dest = hit.choice === undefined ? row : row.objects[hit.choice];
            dest.requireds.push(...JSON.parse(JSON.stringify(app.tmpRequired ?? [])));
        }
    }
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') select(); }}
    onpointerdowncapture={pressTool} onpointermovecapture={move} onpointerupcapture={release}
    onpointercancel={() => { if (press) select(); }}
    onblur={() => { if (press) select(); }}
    onscrollcapture={refresh}
    onresize={refresh} />

{#if mode === 'row' || mode === 'pasteRow' || mode === 'choice'}
    <PlacementTargets bind:this={targets} {canvas} {moving} {drag} close={() => select()}
        placeRow={mode === 'choice' ? undefined : mode === 'pasteRow' ? pasteRow : insertRow} />
{:else if mode}
    <button class="aim" aria-label="Place item" onpointermove={aim} onclick={place}></button>
    {#if (mode === 'price' || mode === 'pocket' || mode === 'stamp') && drag}
        <span class="lifted" style:left={drag.x + 'px'} style:top={drag.y + 'px'}>{dragged}</span>
    {/if}
    {#if target}
        {@const r = target.rect}
        <div class="marker paste" style:left={r.x+'px'} style:top={r.y+'px'}
            style:width={r.width+'px'} style:height={r.height+'px'}></div>
    {/if}
    <div class="hint">
        {target?.label ?? (mode === 'stamp' && stamp ? `${nameOf(stamp)}: click cards` : mode === 'price' ? 'Choose a card' : mode === 'pocket' ? 'Drop it on its card or into the pocket there' : 'Choose a row or card')}
        <button aria-label="Cancel placement" onclick={() => select()}><kbd>Esc</kbd> ×</button>
    </div>
{/if}
{#if !isOpen && !mode}
    <button class="open-tools" aria-label="Tools" onclick={() => isOpen = true}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" stroke-linecap="round"/></svg></button>
{:else if isOpen}
    <button class="behind" aria-label="Close the tools" onclick={() => select()}></button>
{/if}
<aside aria-label="Insert tools" class:is-open={isOpen} class:named={lab('tool-names')}>
    <button data-drag-tool="row" title="Insert row" aria-label="Insert row" aria-pressed={mode === 'row'} onclick={() => select('row')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v8H3zM3 17h9m5-4v8m-4-4h8"/></svg><b>Row</b>
    </button>
    <button data-drag-tool="choice" title="Insert choice" aria-label="Insert choice" aria-pressed={mode === 'choice'} onclick={() => select('choice')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20H3V4h18v8M7 8h10M7 12h5m5 1v8m-4-4h8"/></svg><b>Card</b>
    </button>
    {#if lab('quick-prices')}
        <button data-drag-tool="price" title="Insert price" aria-label="Insert price" aria-pressed={mode === 'price'} onclick={() => { pointId = price.lastPoint; select('price'); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4h8l10 10-8 7zM7.5 8h.01" stroke-linecap="round"/></svg><b>Price</b>
        </button>
    {/if}
    {#if lab('paint') && !(lab('tools-short') && (lab('next-menu') || lab('top-bar')))}
        <button title="Paint" aria-label="Paint" onclick={() => { select(); paint.on = true; }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 3L9.500 13.500M7 13.500c-3 0-3.500 2-3.500 4S3 20.500 2 21c5 .8 8-1 8-4 0-2-1.200-3.500-3-3.500z" stroke-linecap="round"/></svg><b>Look</b>
        </button>
    {/if}
    {#if lab('stamps')}
        <button title="Mark cards" aria-label="Mark cards" aria-expanded={marks} aria-pressed={mode === 'stamp'} onclick={() => { const open = !marks && mode !== 'stamp', wasOpen = isOpen; select(); marks = open; isOpen = wasOpen; }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7zM20 13h-5a2 2 0 0 0-2 2v5"/></svg><b>Marks</b>
        </button>
    {/if}
    {#if marks}
        <section class="marks">
            <p>Drag onto a card, or click and then click cards.</p>
            {@render chip({ kind: 'many' }, 'many', 'more than once')}
            {@render chip({ kind: 'info' }, 'info', 'cannot be taken')}
            <strong>Groups</strong>
            {#each app.groups as group (group.id)}
                <div class="group">
                    {@render chip({ kind: 'group', id: group.id }, 'group:' + group.id, `${group.elements.length} ${group.elements.length === 1 ? 'card' : 'cards'}`)}
                    {#if lab('only-one')}<button class="one" aria-pressed={!!group.editorOnlyOne} aria-label="Only one of {group.name || group.id}" title="The player can take only one card of this group, wherever the cards stand" onclick={() => setOnlyOne(group.id, !group.editorOnlyOne)}>only one</button>{/if}
                </div>
            {/each}
            <form onsubmit={(e) => { e.preventDefault(); if (newGroup.trim()) pickStamp({ kind: 'group', id: addGroup(newGroup.trim()).id }); newGroup = ''; }}>
                <input placeholder="New group…" aria-label="New group" bind:value={newGroup} />
            </form>
        </section>
    {/if}
    {#if !lab('tools-short') || app.tmpRow?.length || app.tmpRequired?.length}
    <button title="Clipboard" aria-label="Clipboard" aria-expanded={clipboard} onclick={() => { const open = !clipboard, wasOpen = isOpen; select(); clipboard = open; isOpen = wasOpen; }}>
        <i class="mdi mdi-clipboard-outline"></i><b>Clipboard</b>
        {#if app.tmpRequired?.length}<small>{app.tmpRequired.length}</small>{/if}
    </button>
    {/if}
    {#if clipboard}
        <section>
            <strong>Clipboard</strong>
            {#if app.tmpRow?.length}
                <button onclick={() => select('pasteRow')}>Insert copied row</button>
            {/if}
            {#if app.tmpRequired?.length}
                <p>Click or drag to apply a copy.</p>
                <button data-drag-tool="paste" aria-label="Apply copied requirements" onclick={() => select('paste')}>
                    {#each app.tmpRequired as rule}<span>{reqSentence(rule)}</span>{/each}
                </button>
            {:else}
                <p>Copy a requirement using its clipboard icon. It will appear here.</p>
            {/if}
        </section>
    {/if}
    {#if lab('tool-undo') && !lab('top-bar')}
        <hr />
        <button class="step" disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo" onclick={undo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L4 9L9 14M4 9H14a5.500 5.500 0 0 1 0 11h-3" stroke-linecap="round"/></svg><b>Undo</b></button>
        <button class="step" disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo" onclick={redo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L20 9L15 14M20 9H10a5.500 5.500 0 0 0 0 11h3" stroke-linecap="round"/></svg><b>Redo</b></button>
    {/if}
</aside>

{#snippet chip(what: Stamp, key: string, hint: string)}
    <button data-drag-tool="stamp" data-stamp={key} onclick={() => pickStamp(what)}>{nameOf(what)}<em>{hint}</em></button>
{/snippet}
{#if mode === 'stamp' && stamp}
    <svelte:element this={'style'}>{marked}</svelte:element>
{/if}

<style>
    .marks strong { display:block; margin-top:10px; }
    .marks button { display:flex; justify-content:space-between; align-items:baseline; gap:10px; padding:7px 10px; margin-top:5px; }
    .group { display:flex; gap:4px; }
    .group > :global(button:first-child) { flex:1; min-width:0; }
    .marks .one { flex:none; width:auto; align-items:center; white-space:nowrap; font-size:12px; opacity:.65; }
    .marks .one[aria-pressed=true] { opacity:1; background:var(--action); color:#fff; }
    .marks em { flex:none; font-size:12px; font-style:normal; opacity:.7; text-align:right; }
    .marks { max-height:70vh; overflow:auto; }
    .marks input { width:100%; height:34px; margin-top:5px; padding:0 10px; border:0; border-radius:6px; background:var(--input); color:inherit; font:inherit; }
    aside, .hint { position:fixed; z-index:62; display:flex; align-items:center; }
    aside, .hint, section { color:var(--ink); background:var(--panel); box-shadow:0 2px 12px #0003; border:1px solid #80838b66; font:14px/1.4 system-ui; border-radius:10px; padding:4px; }
    aside { top:50%; right:6px; transform:translateY(-50%); flex-direction:column; }
    svg { width:22px; height:22px; stroke:currentColor; fill:none; stroke-width:1.8; stroke-linejoin:round; vertical-align:middle; }
    button { color:inherit; background:transparent; border:0; border-radius:6px; padding:8px; }
    [data-drag-tool] { touch-action:none; user-select:none; }
    aside > button { width:38px; height:40px; font-size:21px; padding:0; position:relative; }
    button:hover { background:#85889438; }
    button[aria-pressed=true], button[aria-expanded=true], small { background:var(--action); color:white; }
    small { position:absolute; top:0; right:0; font:11px system-ui; padding:1px 4px; border-radius:10px; }
    section { position:absolute; right:calc(100% + 6px); width:min(270px, 75vw); padding:14px; }
    section p { margin:6px 0; }
    section button { width:100%; background:var(--input); text-align:left; cursor:grab; overflow-wrap:anywhere; max-height:40vh; overflow:auto; }
    span { display:block; }
    .lifted { position:fixed; z-index:64; pointer-events:none; transform:translate(-50%, -130%) rotate(-2deg); padding:6px 14px; border-radius:16px; color:var(--ink); background:var(--panel); box-shadow:0 10px 24px #10152645; font:14px/1.4 system-ui; }
    .aim, .marker { position:fixed; z-index:60; border-radius:0; }
    .aim, .aim:hover { inset:0; width:100%; height:100%; background:transparent; cursor:crosshair; }
    .marker { pointer-events:none; background:var(--accent); box-shadow:0 0 0 1px #fff9; }
    .paste { background:transparent; outline:3px solid var(--accent); outline-offset:-4px; }
    .hint { top:calc(var(--bar, 0px) + 10px); left:50%; transform:translateX(-50%); width:max-content; max-width:90vw; padding-left:14px; gap:10px; pointer-events:none; }
    kbd { font:inherit; }
    .hint button { white-space:nowrap; pointer-events:auto; }
    .open-tools, .behind, aside > button > b { display:none; }
    hr { width:26px; margin:4px 0; border:0; border-top:1px solid #8886; opacity:1; }
    .step:disabled { opacity:.35; }
    @media (min-width:651px) { .named > button { width:52px; height:52px; } .named > button > b { display:block; margin-top:2px; font:500 11px/1.2 system-ui; } .named small { right:6px; } }
    /* On a phone one button, and the tools in a sheet at the bottom: nothing lies over the page. */
    @media(max-width:650px) {
        .open-tools { display:grid; place-items:center; position:fixed; z-index:49; right:12px; bottom:calc(68px + env(safe-area-inset-bottom)); width:46px; height:46px; padding:0; border-radius:50%; color:#fff; background:var(--action); box-shadow:0 2px 12px #0006; }
        .behind, .behind:hover { display:block; position:fixed; z-index:61; inset:0; border-radius:0; background:#0004; }
        aside { top:auto; right:0; bottom:var(--under, 0px); left:0; transform:none; display:none; padding:10px 10px calc(14px + env(safe-area-inset-bottom)); border-width:1px 0 0; border-radius:16px 16px 0 0; box-shadow:0 -6px 26px #0005; }
        aside.is-open { display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; max-height:70dvh; overflow:auto; }
        aside > button { display:grid; justify-items:center; align-content:center; gap:5px; width:auto; height:66px; border-radius:10px; }
        aside > button > b { display:block; font:500 13px/1.2 system-ui; }
        small { right:calc(50% - 24px); }
        section { position:static; order:1; grid-column:1 / -1; width:auto; padding:4px 6px; border:0; box-shadow:none; }
        kbd, hr { display:none; }
    }
    @media(max-width:650px) and (prefers-reduced-motion:no-preference) {
        aside.is-open { animation:up .18s ease-out; }
        @keyframes up { from { translate:0 40px; opacity:0; } }
    }
</style>
