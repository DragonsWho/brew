<!-- Ten players the author's AI has thought up: what they take, what they are left with, what they could not have. -->
{#if !players.list.length || isAsking}
    <p class="lead">Any AI chat can play your game as ten different people: it reads your texts and chooses by them. The editor then takes their cards by your rules and shows what each could not have.</p>
    <ol class="steps">
        <li>
            <textarea rows="2" aria-label="Who should play?" bind:value={wish} placeholder="Who should play? Leave it empty for ten different people"></textarea>
            <select aria-label="Texts" bind:value={texts}><option value="full">with all texts</option><option value="short">texts cut short</option><option value="none">rules only</option></select>
            <CopyTask {task} />
        </li>
        <li>
            <textarea rows="4" aria-label="Its builds" bind:value={answer} oninput={take} spellcheck="false" placeholder="Paste its answer here"></textarea>
            {#if error}<p class="error" role="alert">{error}</p>{/if}
        </li>
    </ol>
    {#if isAsking}<button class="wide" onclick={() => isAsking = false}>Back to the builds</button>{/if}
{:else}
    <div class="bar">
        <span>{players.isBusy ? 'Taking their cards…' : players.isOld ? 'The game has changed since.' : `${players.list.length} players. ${troubled ? `${troubled} could not have all they wanted.` : 'All got what they wanted.'}`}</span>
        {#if players.isOld}<button class="main" disabled={players.isBusy} onclick={() => players.run()}>Try again</button>{/if}
        <button disabled={players.isBusy} onclick={() => isAsking = true}>New players</button>
    </div>
    {#if players.error}<p class="error" role="alert">{players.error}</p>{/if}
    {#each players.list as player, i (i)}
        {@const result = players.results[i]}
        <details class:bad={result && result.refused.length + player.unknown.length > 0}>
            <summary>
                <b>{player.name}</b>
                <small>{player.who}</small>
                {#if result && money.length}<small>Left: {money.map((point) => `${result.left[point.id] ?? '–'} ${point.name.trim() || point.id}`).join(', ')}</small>{/if}
            </summary>
            {#if player.said}<p>“{player.said}”</p>{/if}
            {#if result?.refused.length}<h5>Could not have</h5>
                {#each result.refused as one (one.id)}<button class="card" onclick={() => showCard(one.id)}>{nameOf(one.id)}<small>{whyNot(one)}</small></button>{/each}{/if}
            {#if player.unknown.length}<p class="lead">No card of this game: {player.unknown.join(', ')}</p>{/if}
            {#if result?.code}<button class="see" disabled={play.isBusy} title="Section by section, under Play" onclick={() => { void loadPlay(result.code); onshow(); }}>Show this build</button>{/if}
        </details>
    {/each}
    {#if players.favourites.length}
        <h4>Nearly everybody takes</h4>
        <p class="lead">Maybe too cheap for what it gives.</p>
        {#each players.favourites as { id, n } (id)}<button class="card" onclick={() => showCard(id)}>{nameOf(id)}<small>{n} of {players.results.length}</small></button>{/each}
    {/if}
    {#if players.unwanted.length}
        <details class="unwanted"><summary><b>{players.unwanted.length} cards nobody took</b><small>With ten players many cards stay behind. A whole section of them is worth a look.</small></summary>
            {#each players.unwanted as id (id)}<button class="card" onclick={() => showCard(id)}>{nameOf(id)}</button>{/each}
        </details>
    {/if}
{/if}

<script lang="ts">
    import { onMount } from 'svelte';
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import type { Choice } from '$core/store/types';
    import { isOnBar } from '$lib/analysis';
    import type { Shown } from '$lib/store/editor/agent-logic';
    import { choiceName } from '$lib/store/editor/labels';
    import { players, playersTask, whyNot } from '$lib/store/editor/players.svelte';
    import { loadPlay, play } from '$lib/store/editor/test-play.svelte';
    import CopyTask from './CopyTask.svelte';
    import { showCard } from './rule.svelte';

    let { onshow }: { onshow: () => void } = $props();
    let wish = $state(''), texts = $state<Shown['texts']>('short'), answer = $state(''), error = $state(''), isAsking = $state(false);
    const task = $derived(playersTask(wish, { texts }));
    const money = $derived(app.pointTypes.filter((point) => !point.editorMemory && isOnBar(point)).slice(0, 3));
    const troubled = $derived(players.results.filter(({ refused }, i) => refused.length || players.list[i]?.unknown.length).length);
    const nameOf = (id: string) => (choiceMap.has(id) ? choiceName(choiceMap.get(id)!.choice as Choice) : id);
    function take() {
        error = '';
        if (!answer.trim()) return;
        try {
            void players.take(answer);
            answer = '';
            isAsking = false;
        } catch (e) { error = (e as Error).message; }
    }
    onMount(() => players.wake());
</script>

<style>
    .lead { margin:0 0 10px; font-size:13px; opacity:.85; }
    .steps { margin:0; padding:0; list-style:none; }
    li + li { margin-top:16px; padding-top:16px; border-top:1px solid #8883; }
    button, select, textarea { border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button { min-height:32px; padding:0 12px; }
    button:hover:not(:disabled) { background:color-mix(in srgb, var(--input), currentColor 12%); }
    button:disabled { opacity:.5; }
    textarea { width:100%; padding:8px 10px; resize:vertical; }
    select { width:100%; height:34px; padding:0 10px; }
    .bar { display:flex; align-items:center; gap:8px; margin-bottom:12px; }
    .bar span { flex:1; }
    .main, .main:hover:not(:disabled) { background:var(--action); color:#fff; }
    details { border-top:1px solid #8883; }
    summary { padding:9px 8px; cursor:pointer; list-style:none; }
    summary:hover, .card:hover:not(:disabled) { background:#85889430; }
    b { font-weight:600; }
    small { display:block; font-size:13px; opacity:.8; }
    .bad { box-shadow:inset 3px 0 #c62839; }
    .bad summary { padding-left:12px; }
    details p { margin:4px 12px 8px; }
    h4 { margin:20px 0 4px; font:600 14px/1.4 system-ui; }
    h5 { margin:6px 12px 2px; font:600 13px/1.4 system-ui; }
    .card { display:block; width:100%; padding:5px 8px 5px 12px; border-radius:0; background:transparent; text-align:left; overflow-wrap:anywhere; }
    .see { margin:8px 12px 12px; }
    .unwanted { margin-top:16px; }
    .wide { width:100%; margin-top:14px; }
    .error { color:#a01728; }
</style>
