<!-- A price on a card: a double click opens PriceEditor next to it. -->
<div bind:this={node} class="price" class:open={price.open?.score === score} role="button" tabindex="-1" aria-label="Change price" title="Double-click to change" {ondblclick}>
    {@render children()}
</div>

<script lang="ts">
    import { onMount, type Snippet } from 'svelte';
    import type { Choice, Score } from '$core/store/types';
    import { isSimple, price } from './price.svelte';

    let { score, choice, children }: { score: Score; choice: Choice; children: Snippet } = $props();
    let node: HTMLElement;

    function ondblclick(e?: MouseEvent) {
        if (e && !(e.target as Element).closest('p')) return;
        if (isSimple(score)) price.open = { score, choice, at: node };
        else choice.isEditModeOn = true;
    }
    onMount(() => {
        if (price.fresh === score) {
            price.fresh = undefined;
            ondblclick();
        }
        return () => { if (price.open?.at === node) price.open = undefined; };
    });
</script>

<style>
    .price :global(p) { border-radius:6px; padding:0 6px; margin:0 -6px !important; transition:box-shadow .12s; }
    .price:empty { display:none; }
    .price :global(.score-hidden) { opacity:.45; }
    .price:hover :global(p) { box-shadow:0 0 0 1px #8889; }
    .price.open :global(p) { box-shadow:0 0 0 1px color-mix(in srgb, currentColor 45%, transparent); background:#fff3; }
</style>
