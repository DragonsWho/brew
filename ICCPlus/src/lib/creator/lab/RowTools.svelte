<!-- The tools of a row, beside its heading instead of a bar above it: the page stays as in the game. -->
<div class="tools row-tools" class:has={row.requireds.length || row.editorNote} role="toolbar" aria-label="Tools of the row">
    <MoveHandle kind="row" {number} />
    {#if lab('rules') && row.requireds.length}<RuleKey data={row} inBar />{/if}
    {#if !row.title.replace(/<[^>]*>/g, '').trim()}<span class="name">Row {number}</span>{/if}
    <span class="near">
    {#if lab('rules') && !row.requireds.length}<RuleKey data={row} inBar />{/if}
    <button title="Edit the row" aria-label="Edit row" onclick={() => row.isSimpleEditMode = !row.isSimpleEditMode}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/></svg></button>
    <button title="Collapse the row" aria-label="Collapse row" onclick={onfold}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3l5 5 5-5M4 12h16M7 21l5-5 5 5"/></svg></button>
    </span>
    <span class="more">
        <button title="A note for yourself, kept in the project" aria-label="Note" onclick={write}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v11l-5 5H4zM15 20v-5h5M8 9h8M8 13h4"/></svg></button>
        <button title="Copy the row, also for another tab" aria-label="Copy row" onclick={copy} oncontextmenu={(e) => rowContext(e, row, number - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h12v12H8zM16 8V4H4v12h4"/></svg></button>
        <button title="Open the row and all its cards as forms" aria-label="All forms" onclick={() => row.isEditModeOn = true}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h7v7H4zM14 12h6v7h-6z"/></svg></button>
        <button title="Delete the row" aria-label="Delete row" onclick={() => deleteRow(row, number - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/></svg></button>
    </span>
    {#if isWriting}
        <input {@attach (el) => el.focus()} aria-label="Row note" placeholder="A note…" value={row.editorNote ?? ''} onblur={() => isWriting = false} onkeydown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); isWriting = false; } }}
            oninput={(e) => { if (e.currentTarget.value) row.editorNote = e.currentTarget.value; else delete row.editorNote; }} />
    {:else if row.editorNote}
        <button class="note" title="{row.editorNote} (your note, the player does not see it)" onclick={write}>{row.editorNote}</button>
    {/if}
</div>

<script lang="ts">
    import type { Row } from '$core/store/types';
    import { cloneRow, deleteRow, rowContext } from '$lib/store/editor/rows';
    import { lab } from './flags.svelte';
    import MoveHandle from './MoveHandle.svelte';
    import { showPlacement } from './placement-motion';
    import RuleKey from './RuleKey.svelte';

    let { row, number, onfold }: { row: Row; number: number; onfold: () => void } = $props();
    let isWriting = $state(false);
    const write = () => { isWriting = true; };
    function copy() {
        cloneRow(row, number - 1);
        showPlacement(number);
    }
</script>

<style>
    .tools { position:absolute; z-index:2; display:flex; align-items:center; height:28px; padding:0 3px; border-radius:15px; color:var(--ink); background:var(--panel); box-shadow:0 1px 6px #0005; opacity:.3; transition:opacity .15s, translate .15s; }
    .tools :global(button) { display:grid; place-items:center; height:24px; min-width:24px; padding:0 3px; border:0; border-radius:12px; background:transparent; color:inherit; opacity:1; }
    .tools :global(button:hover) { background:#85889450; }
    .tools :global(button svg) { width:17px; height:17px; }
    .tools :global([class^=move]) { cursor:grab; touch-action:none; }
    svg { fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    /* What is needed seldom slides out when the mouse is on the panel itself. */
    .more, .near { display:flex; overflow:hidden; max-width:0; opacity:0; transition:max-width .22s ease-out, opacity .15s; }
    .tools:is(:hover, :focus-within) .more { max-width:160px; opacity:1; }
    .tools:is(:hover, :focus-within) { opacity:1; }
    .tools { top:4px; left:10px; }
    .has { opacity:.55; }
    :global([data-place-row]:hover) > .tools { opacity:.8; }
    :global([data-place-row]:hover) > .tools .near { max-width:100px; opacity:1; }
    .tools.tools:is(:hover, :focus-within) { opacity:1; }
    .tools:is(:hover, :focus-within) .more { max-width:200px; }
    .name { padding:0 6px 0 2px; font:13px/24px system-ui; white-space:nowrap; }
    .tools .note { display:block; max-width:330px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font:13px/24px system-ui; padding:0 8px; }
    input { width:230px; height:22px; margin:0 4px; padding:0 8px; border:0; border-radius:11px; background:var(--input); color:inherit; font:13px system-ui; }
    /* Which row it is. */
    :global([data-place-row]:has(> .row-tools:hover))::after { content:''; position:absolute; z-index:1; inset:1px; border:2px dashed #7d8699; border-radius:8px; pointer-events:none; }
    @media (max-width:700px) { .tools .note { max-width:110px; } }
    @media (prefers-reduced-motion:reduce) { .tools, .more, .near { transition:none; } }
</style>
