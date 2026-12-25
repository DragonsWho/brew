<!-- How a game is shown in a list: its page, a card on it, and the first picture. -->
<span class="look" class:large={isLarge} style:background={game.colors[0]} style:color={game.colors[2]} aria-hidden="true">
    {#if game.thumb}<img src={game.thumb} alt="" style:border-color={game.colors[1]} />{:else}<span style:background={game.colors[1]}>Aa</span>{/if}
</span>

<script lang="ts">
    import type { Draft } from '$lib/store/editor/drafts.svelte';

    let { game, isLarge = false }: { game: Pick<Draft, 'colors' | 'thumb'>; isLarge?: boolean } = $props();
</script>

<style>
    .look { --w:46px; --h:36px; flex:none; box-sizing:border-box; display:grid; place-items:center; width:var(--w); height:var(--h); border-radius:7px; overflow:hidden; box-shadow:inset 0 0 0 1px #8886; font:600 12px system-ui; }
    .look > span { display:grid; place-items:center; width:65%; height:61%; border-radius:4px; }
    img { box-sizing:border-box; width:calc(100% - 6px); height:calc(100% - 6px); border:1px solid; border-radius:4px; object-fit:cover; }
    .large { --w:72px; --h:56px; border-radius:9px; font-size:17px; }
</style>
