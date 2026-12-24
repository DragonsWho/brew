<!-- The tools of a row, on its upper border: the page stays as in the game. At rest the grip, the key if the row waits for something, the note. -->
<div bind:this={node} class="tools row-tools" class:high={isHigh} class:among={isAmong} class:has={row.requireds.length || row.editorNote} class:is-open={rowEdit.open?.row === row} role="toolbar" aria-label="Tools of the row" style:left={at.x + 'px'} style:top={at.y + 'px'}>
    <MoveHandle kind="row" {number} />
    {#if lab('rules') && row.requireds.length}<RuleKey data={row} inBar />{/if}
    <span class="near">
        {#if lab('rules') && !row.requireds.length}<RuleKey data={row} inBar />{/if}
        <button title="Settings of the row" aria-label="Edit row" onclick={(e) => rowEdit.open = rowEdit.open?.row === row ? undefined : { row, at: e.currentTarget.closest('.tools')! }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/></svg></button>
        {#if !lab('no-forms')}<button class="forms" title="Open the row and all its cards as forms" aria-label="All forms" onclick={() => row.isEditModeOn = true}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h7v7H4zM14 12h6v7h-6z"/></svg></button>{/if}
    </span>
    <span class="more">
        <button title={lab('shelf') ? 'Onto the shelf' : 'Copy the row, also for another tab'} aria-label="Copy row" onclick={copy} oncontextmenu={(e) => rowContext(e, row, number - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h12v12H8zM16 8V4H4v12h4"/></svg></button>
        <button title={isClosed ? 'Open the row' : 'Collapse the row'} aria-label={isClosed ? 'Expand row' : 'Collapse row'} onclick={onfold}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={isClosed ? 'M4 3h16M4 21h16M7 9l5-3 5 3M7 15l5 3 5-3' : 'M7 3l5 5 5-5M4 12h16M7 21l5-5 5 5'}/></svg></button>
        <button title="Delete the row" aria-label="Delete row" onclick={() => deleteRow(row, number - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/></svg></button>
        {#if !row.editorNote && !isWriting}<button title="A note for yourself, kept in the project" aria-label="Note" onclick={write}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v11l-5 5H4zM15 20v-5h5M8 9h8M8 13h4"/></svg></button>{/if}
    </span>
    {#if isWriting}
        <input {@attach (el) => el.focus()} aria-label="Row note" placeholder="A note…" value={row.editorNote ?? ''} onblur={() => isWriting = false} onkeydown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); isWriting = false; } }}
            oninput={(e) => { if (e.currentTarget.value) row.editorNote = e.currentTarget.value; else delete row.editorNote; }} />
    {:else if row.editorNote}
        <button class="note" aria-label="Note" title="{row.editorNote} (your note, the player does not see it)" onclick={write}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v11l-5 5H4zM15 20v-5h5M8 9h8M8 13h4"/></svg><span>{row.editorNote}</span></button>
    {/if}
</div>

<script lang="ts">
    import type { Row } from '$core/store/types';
    import { cloneRow, deleteRow, rowContext } from '$lib/store/editor/rows';
    import { lab } from './flags.svelte';
    import MoveHandle from './MoveHandle.svelte';
    import { isNarrow } from './phone.svelte';
    import { showPlacement } from './placement-motion';
    import { rowEdit } from './price.svelte';
    import { tick } from 'svelte';
    import { shelveRow } from './shelf-out';
    import RuleKey from './RuleKey.svelte';

    let { row, number, isClosed, onfold }: { row: Row; number: number; isClosed: boolean; onfold: () => void } = $props();
    let node: HTMLElement;
    let at = $state({ x: 10, y: 4 });
    let isHigh = $state(false), isAmong = $state(false); // the tools of the cards on the same border
    const OPEN = 112, CARD = 124; // how wide they get under the mouse
    let isWriting = $state(false);
    const write = () => { isWriting = true; };
    function copy() {
        if (lab('shelf')) return shelveRow(row);
        cloneRow(row, number - 1);
        showPlacement(number);
    }

    // On the upper border of the row, a little right of its title.
    $effect(() => {
        void [isClosed, row.template, row.image, row.isButtonRow, row.isSimpleEditMode];
        const section = node.parentElement!, sizes = new ResizeObserver(place);
        let title: HTMLElement | null = null;
        function place() {
            if (!title?.isConnected) return;
            const box = section.getBoundingClientRect(), it = title.getBoundingClientRect(), style = getComputedStyle(title);
            const isEmpty = !title.textContent, size = parseFloat(style.fontSize), isGhost = title.classList.contains('ghost');
            const half = isGhost ? size * 2.1 : 52;
            const right = !isEmpty ? it.right : style.textAlign === 'left' ? it.left + half * 2 : it.left + it.width / 2 + half;
            const x = right - box.left + 14, isRoom = x < box.width - 270;
            // An open row has them on its border: over a title they would be in the way. Without a title the tools of its cards are there too, at
            // the right end of each: left of those, or above them when the cards are too narrow.
            const edge = isRoom ? x : Math.max(8, box.width - 270);
            const cards = isClosed ? [] : [...section.querySelectorAll('.card-tools')].map((el) => el.getBoundingClientRect()).filter((it) => it.height && it.top - box.top < 17);
            const inWay = (at: number) => cards.some((it) => at < it.right - box.left + 4 && at + OPEN > it.right - box.left - CARD);
            const free = inWay(edge) ? cards.map((it) => it.right - box.left - CARD - OPEN).filter((at) => at >= 4 && at < edge && !inWay(at)).at(-1) : edge;
            isAmong = cards.length > 0;
            isHigh = free === undefined && !isNarrow();
            at = { x: free ?? edge, y: isClosed ? Math.max(3, it.top - box.top + it.height / 2 - 14) : isHigh ? cards[0].top - box.top - 31 : -14 };
        }
        void tick().then(() => {
            title = section.querySelector<HTMLElement>('.fold-title, .row-header h2 > .in-place-text');
            sizes.observe(section);
            if (title) sizes.observe(title);
            if (title?.closest('.row-header')) sizes.observe(title.closest('.row-header')!);
        });
        return () => sizes.disconnect();
    });
</script>

<style>
    .tools { position:absolute; z-index:4; display:flex; align-items:center; height:28px; padding:0 3px; border-radius:15px; color:var(--ink); background:var(--panel); box-shadow:0 0 0 1px #8885, 0 1px 6px #0005; opacity:.42; transition:opacity .15s, translate .15s; }
    .tools :global(button) { display:grid; place-items:center; height:24px; min-width:24px; padding:0 3px; border:0; border-radius:12px; background:transparent; color:inherit; opacity:1; }
    .tools :global(button:hover) { background:#85889450; }
    .tools :global(button svg) { width:17px; height:17px; }
    .tools :global([class^=move]) { cursor:grab; touch-action:none; }
    svg { fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    /* What is needed seldom slides out when the mouse is on the panel itself. */
    .more, .near { display:flex; overflow:hidden; max-width:0; opacity:0; transition:max-width .22s ease-out, opacity .15s; }
    .tools:is(:hover, :focus-within) { z-index:6; opacity:1; }
    /* The border of the first row is the end of the page: some room above it, in the editor only. */
    :global([data-place-row="0"]:has(> .row-tools)) { margin-top:20px; }
    :global([data-place-row="0"]:has(> .row-tools.high)) { margin-top:48px; }
    .has { opacity:.6; }
    :global([data-place-row]:hover) > .tools { opacity:.8; }
    @media (hover:hover) { :global([data-place-row]:hover) > .tools .near { max-width:110px; opacity:1; } }
    .tools.tools:is(:hover, :focus-within) { opacity:1; }
    @media (hover:hover) { .tools:is(:hover, :focus-within) .more { max-width:200px; opacity:1; } }
    .tools .note { display:flex; align-items:center; gap:5px; padding:0 8px; }
    .note span { max-width:330px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font:13px/24px system-ui; }
    input { width:230px; height:22px; margin:0 4px; padding:0 8px; border:0; border-radius:11px; background:var(--input); color:inherit; font:13px system-ui; }
    /* Which row it is. */
    :global([data-place-row]:has(> .row-tools:hover))::after { content:''; position:absolute; z-index:1; inset:1px; border:2px dashed #7d8699; border-radius:8px; pointer-events:none; }
    /* As on a card (CardTools.svelte): grip and pencil always, the rest with the settings of the row. */
    @media (hover:none) {
        .tools { height:30px; opacity:.75; }
        .tools :global(button) { height:30px; min-width:34px; }
        .tools:not(.is-open) .near > :global(:is(.rule-key, .forms)) { display:none; }
        .near, .is-open .more { max-width:none; opacity:1; }
    }
    @media (max-width:650px) { .tools { left:auto !important; right:8px; } .tools.among { left:12px !important; right:auto; } .tools:not(.is-open) .note span { display:none; } }
    @media (max-width:700px) { .note span { max-width:110px; } }
    @media (prefers-reduced-motion:reduce) { .tools, .more, .near { transition:none; } }
</style>
