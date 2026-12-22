<!-- Prices the player does not see: a badge while the mouse is on the card, the list over it. They take no room on the card. -->
{#if hidden.length}
    <div class="hidden-prices">
        <div class="list">
            {#each hidden as score (score.idx)}
                <InPlaceScore {score} {choice}><p>{plainText([score.beforeText, Math.abs(score.value), score.afterText].filter((part) => part !== '').join(' '))}</p></InPlaceScore>
            {/each}
        </div>
        <span class="count" title="Prices the player does not see">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10 5.2A10 10 0 0 1 22 12a14 14 0 0 1-3 3.8M6.500 6.500A14 14 0 0 0 2 12a10.500 10.500 0 0 0 15.500 5.500M9.500 9.500a3.500 3.500 0 0 0 5 5"/></svg>{hidden.length}
        </span>
    </div>
{/if}

<script lang="ts">
    import { isScoreShown } from '$core/store/engine/requirements';
    import { plainText } from '$core/store/text/html';
    import type { Choice } from '$core/store/types';
    import InPlaceScore from './InPlaceScore.svelte';

    let { choice }: { choice: Choice } = $props();
    const hidden = $derived(choice.scores.filter((score) => score.id && !isScoreShown(score)));
</script>

<style>
    .hidden-prices {
        position:absolute; left:10px; bottom:8px; z-index:2; border-radius:8px; opacity:0; visibility:hidden; transition:opacity .12s, visibility .12s;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); box-shadow:0 2px 8px #0003; font:13px/1.4 system-ui;
    }
    :global(:hover) > .hidden-prices, .hidden-prices:has(:global(.price.open)) { opacity:1; visibility:visible; }
    .count { display:flex; align-items:center; gap:5px; padding:3px 8px; }
    svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .list { display:none; padding:6px 12px 2px; white-space:nowrap; }
    .hidden-prices:hover .list, .hidden-prices:has(:global(.price.open)) .list { display:block; }
    p { padding:3px 6px; user-select:none; }
</style>
