<!-- The pocket of a card, level with its prices: the ones the player does not see and the author has put away. A badge
     while the mouse is on the card, the list under it. Takes no room; stays open while a hidden price is dragged. -->
<div class="line" bind:this={line}>
{#if pocket.length || price.moving === choice}
    <div class="hidden-prices" class:waiting={price.moving === choice} data-pocket style={spot}>
        <span class="count" title="Prices the player does not see">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10 5.2A10 10 0 0 1 22 12a14 14 0 0 1-3 3.8M6.5 6.5A14 14 0 0 0 2 12a10.5 10.5 0 0 0 15.5 5.5M9.5 9.5a3.5 3.5 0 0 0 5 5"/></svg>{pocket.length}
        </span>
        <div class="list">
            {#each pocket as score (score)}
                <InPlaceScore {score} {choice}><p>{plainText([score.beforeText, Math.abs(score.value), score.afterText].filter((part) => part !== '').join(' '))}</p></InPlaceScore>
            {/each}
        </div>
    </div>
{/if}
</div>

<script lang="ts">
    import { plainText } from '$core/store/text/html';
    import type { Choice } from '$core/store/types';
    import { isMemory } from '$lib/store/editor/deeds';
    import InPlaceScore from './InPlaceScore.svelte';
    import { inPocket, price } from './price.svelte';

    let { choice }: { choice: Choice } = $props();
    const pocket = $derived(choice.scores.filter((score) => inPocket(score) && !isMemory(score)));
    let line: HTMLElement;
    let spot = $state('');

    // Next to the first price: before it, after it when there is no room. Without prices, under the title.
    function place() {
        const at = line.getBoundingClientRect();
        const first = [...line.parentElement!.querySelectorAll('.price p')].find((p) => !line.contains(p))?.getBoundingClientRect();
        if (!first?.width) spot = 'left:50%; transform:translateX(-50%)';
        else spot = `top:${first.top - at.top + first.height / 2 - 11}px; ` + (first.left - at.left > 76 ? `right:${at.right - first.left + 8}px` : `left:${first.right - at.left + 8}px`);
    }
    $effect(() => {
        void [pocket.length, price.moving];
        const card = line.closest('[data-card]');
        place();
        card?.addEventListener('pointerenter', place);
        return () => card?.removeEventListener('pointerenter', place);
    });
</script>

<style>
    .hidden-prices {
        position:absolute; z-index:3; min-height:22px; width:max-content; border-radius:8px; opacity:0; visibility:hidden; transition:opacity .12s, visibility .12s;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); box-shadow:0 2px 8px #0003; font:13px/1.4 system-ui;
    }
    /* The list may be longer than the card. */
    :global([data-card]:has(.hidden-prices:is(:hover, :has(.price.open)))) { overflow:visible !important; position:relative; z-index:5; }
    .line { position:relative; width:100%; height:0; }
    :global([data-card]:hover) .hidden-prices, .waiting, .hidden-prices:has(:global(.price.open)) { opacity:1; visibility:visible; }
    .count { display:flex; align-items:center; gap:5px; padding:1px 8px; }
    .waiting { outline:2px dashed var(--accent, #6b7cff); outline-offset:2px; }
    .waiting .count { padding:1px 18px; }
    svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .list { display:none; padding:2px 12px 6px; white-space:nowrap; }
    .hidden-prices:hover .list, .hidden-prices:has(:global(.price.open)) .list { display:block; }
    .waiting .list { display:none !important; }
    .list :global(.unseen p) { opacity:1; }
    .list :global(.unseen p)::before { display:none; }
    p { display:flex; align-items:center; padding:3px 6px; }
</style>
