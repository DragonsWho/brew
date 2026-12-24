<!-- A price on a card: a double click opens PriceEditor next to it. -->
<div bind:this={node} class="price" class:open={price.open?.score === score} class:look={isSeen} class:unseen={isHidden(score)}
    data-drag-tool={isHidden(score) ? 'pocket' : lab('shelf') && !choice.editorFree ? 'tag' : undefined} data-score={choice.scores.indexOf(score)} role="button" tabindex="-1" aria-label="Change price" title={isHidden(score) ? 'The player does not see it. Double-click to change, drag to put it into the pocket or back.' : 'Double-click to change'} {ondblclick}>
    {@render children()}
</div>

<script lang="ts">
    import { onMount, untrack, type Snippet } from 'svelte';
    import type { Choice, Score } from '$core/store/types';
    import { choiceMap } from '$core/store/state/app.svelte';
    import { lab } from './flags.svelte';
    import { isHidden, isSimple, openForm, price } from './price.svelte';

    let { score, choice, children }: { score: Score; choice: Choice; children: Snippet } = $props();
    let node: HTMLElement;

    function ondblclick(e?: MouseEvent) {
        if (e && !(e.target as Element).closest('p')) return;
        if (isSimple(score)) price.open = { score, choice, at: node };
        else openForm(choiceMap.get(choice.id)!.row, choice);
    }
    // Asked for again: it is shown in place of a second one.
    let isSeen = $state(false);
    $effect(() => {
        const ask = price.look;
        if (ask?.score !== score) return;
        price.look = undefined;
        isSeen = false;
        node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        setTimeout(() => isSeen = true);
        setTimeout(() => isSeen = false, 1600);
        if (ask.isOpen) untrack(() => ondblclick());
    });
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
    .unseen { cursor:grab; user-select:none; }
    .unseen :global(p) { opacity:.7; }
    .unseen :global(p)::before {
        content:''; flex:none; width:1.15em; height:1.15em; margin-right:.35em; background:currentColor;
        mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M3 3l18 18M10 5.2A10 10 0 0 1 22 12a14 14 0 0 1-3 3.8M6.5 6.5A14 14 0 0 0 2 12a10.5 10.5 0 0 0 15.5 5.5M9.5 9.5a3.5 3.5 0 0 0 5 5'/%3E%3C/svg%3E") center / contain no-repeat;
    }
    [data-drag-tool=tag] { user-select:none; }
    .look :global(p) { animation:look .5s ease-in-out 3; }
    @keyframes look { 50% { box-shadow:0 0 0 3px #f2b632, 0 0 18px 6px #f2b63299; background:#f2b63255; } }
    .price:hover :global(p) { box-shadow:0 0 0 1px #8889; }
    .price.open :global(p) { box-shadow:0 0 0 1px color-mix(in srgb, currentColor 45%, transparent); background:#fff3; }
</style>
