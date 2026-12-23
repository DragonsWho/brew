<!-- What is broken in the rules: found by reading them, nothing is guessed. Goes along with every change. -->
<p class="lead">Cards nobody can take, sections nobody can see, effects that point nowhere. What players may like is not judged.</p>
{#if !parts[0][1].length}<p>✓ No broken rules.</p>{/if}
{#each parts as [title, groups] (title)}
    {#if groups.length}<h4>{title}</h4>{/if}
    {#each groups as [text, list] (text)}
        {#if list.length < 4}
            {#each list as problem, i (i)}<div class="hint" class:bad={title === BROKEN}><button onclick={() => go(problem.id)}><b>{problem.name}</b><small>{text}</small></button></div>{/each}
        {:else}
            <details class:bad={title === BROKEN}><summary><b>{list[0].name} and {list.length - 1} more</b><small>{text}.{title === BROKEN ? ' If you have locked them on purpose, all is well.' : ''}</small></summary>
                {#each list as problem, i (i)}<button onclick={() => go(problem.id)}>{problem.name}</button>{/each}
            </details>
        {/if}
    {/each}
{/each}

<script lang="ts">
    import { app, choiceMap, rowMap } from '$core/store/state/app.svelte';
    import { checkGame, type Problem } from '$lib/store/editor/check-game';
    import { history } from '$lib/store/editor/history.svelte';
    import { untrack } from 'svelte';
    import { showCard } from './rule.svelte';

    const BROKEN = 'Broken rules';
    const problems = $derived((history.turn, untrack(checkGame)));
    // What was deleted or locked is often named by many: one line for all of them.
    const grouped = (list: Problem[]) => [...new Set(list.map(({ text }) => text))].map((text) => [text, list.filter((one) => one.text === text)] as const);
    const parts = $derived([[BROKEN, ['never', 'gone']], ['Effects that point nowhere', ['lost']], ['Also', ['empty', 'away']]].map(([title, kinds]) => [title as string, grouped(problems.filter(({ kind }) => kinds.includes(kind)))] as const));
    function go(id: string) {
        if (choiceMap.has(id)) showCard(id);
        else if (rowMap.has(id)) document.getElementById('studio-row-' + app.rows.findIndex((row) => row.id === id))?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
</script>

<style>
    h4 { margin:16px 0 6px; font:600 14px/1.4 system-ui; }
    .lead { margin:0 0 8px; font-size:13px; opacity:.8; }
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
</style>
