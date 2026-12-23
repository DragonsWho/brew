<!-- Who has played and when: over the hints and the numbers. -->
<div class="bar">
    {#if trial.done !== undefined}
        <progress value={trial.done}></progress><button onclick={() => trial.stop()}>Stop</button>
    {:else if trial.stats}
        <span>{trial.isOld ? 'The game has changed since.' : `Played ${trial.stats.runs} times by the editor.${trial.stats.isCut ? ' There was no time for more.' : ''}`}</span>
        <button class:main={trial.isOld} onclick={() => trial.run()}>Play again</button>
    {:else}<span>{trial.error ? '' : 'The editor plays your game itself, 300 times.'}</span><button class="main" onclick={() => trial.run()}>Play</button>{/if}
</div>
{#if trial.stats}
    <details><summary>Who are these players?</summary>
        <p>They see your rules and prices, but do not read a word and look at no picture. So they find what cannot be taken or paid. What players will <em>like</em> they do not know. There are six kinds:</p>
        <ul>{#each Object.values(KINDS) as [name, what] (name)}<li><b>{name}</b> – {what}</li>{/each}</ul>
    </details>
{/if}
{#if trial.stats?.lost}{@const { row, n } = trial.stats.lost}<p class="lost">Only {n} of {trial.stats.runs} players came past “{rowMap.has(row) ? rowName(rowMap.get(row)!) : row}”: what is said of the later sections rests on few plays.</p>{/if}
{#each trial.unsure as id (id)}
    <div class="bar ask"><span>May a player go below zero in <b>{app.pointTypes.find((point) => point.id === id)?.name.trim() || id}</b>?</span><button onclick={() => trial.decide(id, true)}>No</button><button onclick={() => trial.decide(id, false)}>Yes</button></div>
{/each}
{#if trial.error}<p class="error" role="alert">{trial.error}</p>{/if}

<script lang="ts">
    import { onMount } from 'svelte';
    import { app, rowMap } from '$core/store/state/app.svelte';
    import type { Style } from '$lib/analysis';
    import { rowName } from '$lib/store/editor/labels';
    import { trial } from '$lib/store/editor/trial.svelte';

    const KINDS: Record<Style, [string, string]> = {
        random: ['Random', 'takes whatever is open, now this, now that.'],
        spender: ['Takes all it can', 'goes on until nothing more can be paid.'],
        saver: ['Takes little', 'answers the questions, else only a few cheap cards.'],
        dear: ['The dearest first', 'takes the most expensive card it can pay.'],
        drawbacks: ['Drawbacks first', 'collects all cards that give points, then spends them.'],
        theme: ['What fits together', 'takes cards that your rules connect with each other.'],
    };

    onMount(() => { if (!trial.stats && trial.done === undefined) void trial.run(); });
</script>

<style>
    .bar { display:flex; align-items:center; gap:10px; min-height:34px; margin-bottom:12px; }
    .ask { margin:-4px 0 12px; padding:8px 10px; border-radius:9px; background:#85889426; }
    span, progress { flex:1; min-width:0; }
    progress { height:8px; accent-color:var(--accent); }
    button { min-height:32px; padding:0 12px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .main { background:var(--action); color:#fff; }
    .error { color:#a01728; }
    .lost { margin:0 0 12px; padding:9px 11px; border-radius:9px; background:#85889426; }
    details { margin:-6px 0 12px; font-size:13px; }
    summary { cursor:pointer; opacity:.8; }
    details p, ul { margin:6px 0 0; }
    ul { padding-left:18px; }
</style>
