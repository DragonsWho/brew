<!-- How much is taken while the game is tried out in the editor: opens the test panel, clears with one click, brings back. -->
{#if count || play.last}
    <div class="play-pill">
        {#if count}<button class="open" title="Test and balance" onclick={onopen}>{count} taken</button><button aria-label="Clear what is taken" title="Clear what is taken" disabled={play.isBusy} onclick={clearPlay}>×</button>
        {:else}<button class="open" disabled={play.isBusy} onclick={bringBack}>↶ Bring back</button>{/if}
    </div>
{/if}

<script lang="ts">
    import { bringBack, clearPlay, countTaken, play } from '$lib/store/editor/test-play.svelte';

    let { onopen }: { onopen: () => void } = $props();
    const count = $derived(countTaken());
</script>

<style>
    .play-pill { position:fixed; z-index:49; left:10px; bottom:68px; display:flex; border-radius:17px; overflow:hidden; color:var(--ink); background:var(--panel); box-shadow:0 2px 10px #0004; font:13px system-ui; }
    button { height:32px; padding:0 10px; border:0; background:transparent; color:inherit; font:inherit; }
    .open { padding-left:14px; }
    button:hover:not(:disabled) { background:#85889438; }
    button + button { padding:0 13px 0 9px; font-size:17px; }
</style>
