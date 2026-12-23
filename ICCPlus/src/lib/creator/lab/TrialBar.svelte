<!-- Who has played and when: over the hints and the numbers. -->
<div class="bar">
    {#if trial.done !== undefined}
        <progress value={trial.done}></progress><button onclick={() => trial.stop()}>Stop</button>
    {:else if trial.stats}
        <span>{trial.isOld ? 'The game has changed since.' : `Played ${trial.stats.runs} times by six kinds of players.${trial.stats.isCut ? ' There was no time for more.' : ''}`}</span>
        <button class:main={trial.isOld} onclick={() => trial.run()}>Play again</button>
    {:else}<span>{trial.error ? '' : 'The editor plays your game itself, 300 times.'}</span><button class="main" onclick={() => trial.run()}>Play</button>{/if}
</div>
{#each trial.unsure as id (id)}
    <div class="bar ask"><span>May a player go below zero in <b>{app.pointTypes.find((point) => point.id === id)?.name.trim() || id}</b>?</span><button onclick={() => trial.decide(id, true)}>No</button><button onclick={() => trial.decide(id, false)}>Yes</button></div>
{/each}
{#if trial.error}<p role="alert">{trial.error}</p>{/if}

<script lang="ts">
    import { onMount } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { trial } from '$lib/store/editor/trial.svelte';

    onMount(() => { if (!trial.stats && trial.done === undefined) void trial.run(); });
</script>

<style>
    .bar { display:flex; align-items:center; gap:10px; min-height:34px; margin-bottom:12px; }
    .ask { margin:-4px 0 12px; padding:8px 10px; border-radius:9px; background:#85889426; }
    span, progress { flex:1; min-width:0; }
    progress { height:8px; accent-color:var(--accent); }
    button { min-height:32px; padding:0 12px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .main { background:var(--action); color:#fff; }
    p { color:#a01728; }
</style>
