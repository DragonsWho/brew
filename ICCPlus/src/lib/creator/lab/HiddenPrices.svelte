<!-- The pocket of a card, level with its prices: the ones the player does not see and the author has put away. A badge
     while the mouse is on the card, the list under it. Takes no room; stays open while a hidden price is dragged. -->
{#if pocket.length || price.moving === choice}
    <div class="hidden-prices" class:right={align === 'left' || align === 'justify'} class:waiting={price.moving === choice} data-pocket>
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

<script lang="ts">
    import { getStyling } from '$core/store/styling/styling';
    import { plainText } from '$core/store/text/html';
    import type { Choice, Row } from '$core/store/types';
    import InPlaceScore from './InPlaceScore.svelte';
    import { inPocket, price } from './price.svelte';

    let { row, choice }: { row: Row; choice: Choice } = $props();
    const pocket = $derived(choice.scores.filter(inPocket));
    // On the side where the prices are not.
    const align = $derived(getStyling('privateTextIsOn', row, choice).scoreTextAlign);
</script>

<style>
    .hidden-prices {
        position:absolute; left:6px; z-index:3; border-radius:8px; opacity:0; visibility:hidden; transition:opacity .12s, visibility .12s;
        color:var(--ink, #202127); background:var(--panel, #d5d6da); box-shadow:0 2px 8px #0003; font:13px/1.4 system-ui;
    }
    .right { left:auto; right:6px; }
    :global([data-card]:hover) .hidden-prices, .waiting, .hidden-prices:has(:global(.price.open)) { opacity:1; visibility:visible; }
    .count { display:flex; align-items:center; gap:5px; padding:1px 8px; }
    .waiting { outline:2px dashed var(--accent, #6b7cff); outline-offset:2px; }
    .waiting .count { padding:8px 16px; }
    svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .list { display:none; padding:2px 12px 6px; white-space:nowrap; }
    .hidden-prices:hover .list, .hidden-prices:has(:global(.price.open)) .list { display:block; }
    .waiting .list { display:none !important; }
    .list :global(.unseen p) { opacity:1; }
    .list :global(.unseen p)::before { display:none; }
    p { display:flex; align-items:center; padding:3px 6px; }
</style>
