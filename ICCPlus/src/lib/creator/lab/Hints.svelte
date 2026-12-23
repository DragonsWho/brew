<!-- What the editor itself has to say of the game: broken rules first, then what the automatic players have run into. -->
<TrialBar />
{#if groups.length}<h4>Broken rules</h4>{/if}
{#each groups as [text, list] (text)}
    {#if list.length < 4}
        {#each list as problem, i (i)}<div class="hint bad"><button onclick={() => showCard(problem.id)}><b>{problem.name}</b><small>{text}</small></button></div>{/each}
    {:else}
        <details class="bad"><summary><b>{list[0].name} and {list.length - 1} more</b><small>{text}</small></summary>
            {#each list as problem, i (i)}<button onclick={() => showCard(problem.id)}>{problem.name}</button>{/each}
        </details>
    {/if}
{/each}
{#if trial.hints.length}<h4>What the players ran into</h4><p class="lead">Worth a look, not always a mistake: you may have meant it so.</p>{/if}
{#each trial.hints.slice(0, isLong ? undefined : 12) as hint, i (i)}
    {@const example = hint.example === undefined ? undefined : trial.stats?.examples[hint.example]}
    <div class="hint">
        <button onclick={() => go(hint.ids[0])}><b>{hint.text}</b><small>{hint.why}</small></button>
        {#if example}<button class="see" disabled={play.isBusy} title="Load a play in which this happens" onclick={() => { void loadPlay(example.code); go(hint.ids[0]); }}>See it</button>{/if}
    </div>
{/each}
{#if trial.hints.length > 12 && !isLong}<button class="more" onclick={() => isLong = true}>and {trial.hints.length - 12} more</button>{/if}
{#if trial.stats && trial.done === undefined && !trial.hints.length && !trial.problems.length}<p>Nothing stands out.</p>{/if}

<script lang="ts">
    import { app, choiceMap, rowMap } from '$core/store/state/app.svelte';
    import { loadPlay, play } from '$lib/store/editor/test-play.svelte';
    import { showCard } from './rule.svelte';
    import { trial } from '$lib/store/editor/trial.svelte';
    import TrialBar from './TrialBar.svelte';

    let isLong = $state(false);
    // A deleted card is often named by many: one line for all of them.
    const groups = $derived([...new Set(trial.problems.map(({ text }) => text))].map((text) => [text, trial.problems.filter((one) => one.text === text)] as const));
    function go(id: string) {
        if (choiceMap.has(id)) showCard(id);
        else if (rowMap.has(id)) document.getElementById('studio-row-' + app.rows.findIndex((row) => row.id === id))?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
</script>

<style>
    h4 { margin:16px 0 6px; font:600 14px/1.4 system-ui; }
    .lead { margin:-4px 0 8px; font-size:13px; opacity:.8; }
    .hint { display:flex; align-items:center; gap:6px; border-top:1px solid #8883; }
    button { border:0; border-radius:8px; background:transparent; color:inherit; font:inherit; }
    .hint > button:first-child { flex:1; min-width:0; padding:9px 6px; text-align:left; overflow-wrap:anywhere; }
    .hint > button:hover { background:#85889430; }
    details { border-top:1px solid #8883; }
    summary { padding:9px 12px; cursor:pointer; list-style:none; }
    summary:hover { background:#85889430; }
    details > button { display:block; width:100%; padding:5px 12px 5px 24px; text-align:left; overflow-wrap:anywhere; }
    details > button:hover { background:#85889430; }
    b { display:block; font-weight:600; }
    small { display:block; font-size:13px; opacity:.8; }
    .bad { box-shadow:inset 3px 0 #c62839; }
    .bad > button:first-child { padding-left:12px; }
    .see, .more { min-height:32px; padding:0 11px; background:var(--input); white-space:nowrap; }
    .more { width:100%; margin-top:8px; }
</style>
