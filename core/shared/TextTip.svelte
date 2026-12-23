<!-- The explanation behind a word: <span data-tip="...">. One bubble for the page; a finger opens it by a tap, which then does not take the card. -->
<svelte:document onpointerover={over} onpointerout={(e) => { if (e.pointerType === 'mouse' && tipOf(e)) word = undefined; }} onclickcapture={tap} onscrollcapture={() => word = undefined} />
{#if word}
    <div class="text-tip" role="tooltip" bind:clientWidth={width} bind:clientHeight={height} style:left="{left}px" style:top="{top}px">{word.getAttribute('data-tip')}</div>
{/if}

<script lang="ts">
    let word = $state.raw<HTMLElement>(), width = $state(0), height = $state(0);
    const box = $derived(word?.getBoundingClientRect() ?? new DOMRect());
    const left = $derived(Math.max(8, Math.min(innerWidth - width - 8, box.left + box.width / 2 - width / 2)));
    const top = $derived(box.top - height - 7 < 4 ? box.bottom + 7 : box.top - height - 7);
    let isTouch = false;

    const tipOf = (e: Event) => (e.target as Element).closest?.<HTMLElement>('[data-tip]') ?? undefined;
    function over(e: PointerEvent) {
        isTouch = e.pointerType !== 'mouse';
        if (!isTouch) word = tipOf(e);
    }
    function tap(e: MouseEvent) {
        if (!isTouch) return;
        const at = tipOf(e);
        word = at === word ? undefined : at;
        if (at) e.stopPropagation();
    }
</script>

<style>
    .text-tip { position:fixed; z-index:3000; width:max-content; max-width:min(320px, calc(100vw - 16px)); padding:7px 11px; border-radius:8px; background:#1c1d22; color:#f2f2f5; box-shadow:0 4px 18px #0007; font:14px/1.45 system-ui; pointer-events:none; }
    :global([data-tip]) { text-decoration:underline dotted; text-underline-offset:.22em; cursor:help; }
</style>
