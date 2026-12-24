<!-- The tools of a card, lying on its corner while it looks as in the game: at rest only
     the grip (and the key, if it needs something), the rest with the mouse. The grip keeps its place. -->
<div class="tools card-tools" class:has={choice.requireds.length} class:is-open={cardEdit.open?.choice === choice} data-card-tools={choice.id} role="toolbar" aria-label="Tools of the card">
    <span class="more">
        <button title={lab('shelf') ? 'Onto the shelf' : 'Copy the card'} aria-label="Copy card" onclick={copy}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h12v12H8zM16 8V4H4v12h4"/></svg></button>
        <button title="Delete the card" aria-label="Delete card" onclick={() => deleteChoice(row, choice)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/></svg></button>
    </span>
    <span class="near"><button title="Settings of the card" aria-label="Edit card" onclick={(e) => cardEdit.open = cardEdit.open?.choice === choice ? undefined : { row, choice, at: e.currentTarget.closest<HTMLElement>('.position-relative')! }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/></svg></button>{#if lab('rules') && !choice.requireds.length}<RuleKey data={choice} inBar />{/if}</span>
    {#if lab('rules') && choice.requireds.length}<RuleKey data={choice} inBar />{/if}
    <MoveHandle kind="choice" {number} />
</div>

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { cloneChoice, deleteChoice } from '$lib/store/editor/rows';
    import { lab } from './flags.svelte';
    import MoveHandle from './MoveHandle.svelte';
    import { showPlacement } from './placement-motion';
    import { cardEdit } from './price.svelte';
    import { shelveCard } from './shelf-out';
    import RuleKey from './RuleKey.svelte';

    let { row, choice, number }: { row: Row; choice: Choice; number: number } = $props();
    function copy() {
        if (lab('shelf')) return shelveCard(choice);
        cloneChoice(row, choice, number);
        showPlacement(app.rows.indexOf(row), number);
    }
</script>

<style>
    .tools { position:absolute; z-index:2; display:flex; align-items:center; height:28px; padding:0 3px; border-radius:15px; color:var(--ink); background:var(--panel); box-shadow:0 0 0 1px #8885, 0 1px 6px #0005; opacity:.42; transition:opacity .15s, translate .15s; }
    .tools :global(button) { display:grid; place-items:center; height:24px; min-width:24px; padding:0 3px; border:0; border-radius:12px; background:transparent; color:inherit; opacity:1; }
    .tools :global(button:hover) { background:#85889450; }
    .tools :global(button svg) { width:17px; height:17px; }
    .tools :global([class^=move]) { cursor:grab; touch-action:none; }
    svg { fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    /* What is needed seldom slides out when the mouse is on the panel itself. */
    .more, .near { display:flex; overflow:hidden; max-width:0; opacity:0; transition:max-width .22s ease-out, opacity .15s; }
    @media (hover:hover) { .tools:is(:hover, :focus-within) .more { max-width:160px; opacity:1; } }
    .tools:is(:hover, :focus-within) { opacity:1; }
    .tools { top:-15px; right:8px; }
    @media (hover:hover) { :global(.position-relative:hover) > .tools .near { max-width:70px; opacity:1; } }
    .has { opacity:.6; }
    :global(.position-relative:hover) > .tools { opacity:.95; }
    /* A finger cannot hover, and what slides out under it eats the first tap: the pencil is always there, the rest comes with the settings. */
    @media (hover:none) {
        .tools { height:30px; opacity:.75; }
        .tools :global(button) { height:30px; min-width:34px; }
        .tools:not(.is-open) .near :global(.rule-key) { display:none; }
        .near, .is-open .more { max-width:none; opacity:1; }
    }
    @media (prefers-reduced-motion:reduce) { .tools, .more, .near { transition:none; } }
</style>
