<!-- The game tried on builds: of real players from cyoa.cafe, and of players an AI has thought up. -->
<h4 class="first">Players on cyoa.cafe</h4>
{#if cafe.list.length}
    <div class="bar">
        <span>{cafe.isBusy ? 'Taking their cards…' : cafe.isOld ? 'The game has changed since.' : `${cafe.sound.length} builds${cafeGame.total > cafe.sound.length ? ` of ${cafeGame.total}` : ''}, without names.`}</span>
        {#if cafe.isOld}<button class="main" disabled={cafe.isBusy} onclick={() => cafe.run()}>Try again</button>{:else}<button disabled={cafe.isBusy} onclick={() => cafe.set([])}>Another link</button>{/if}
    </div>
    {#if cafe.broken.length}
        <details class="bad" open><summary><b>{cafe.broken.length} {cafe.broken.length === 1 ? 'build does' : 'builds do'} not work any more</b><small>They did before your changes.</small></summary>
            {@render reasons(cafe.broken)}
        </details>
    {/if}
    {#if cafe.ends.length}
        <table>
            <thead><tr><th>What is left in the end</th><th title="Half of the players have more, half have less">Middle</th><th>From – to</th></tr></thead>
            <tbody>{#each cafe.ends as { id, name, start, middle, least, most, below } (id)}<tr><td>{name}<small>of {start}{below ? `, ${below} below zero` : ''}</small></td><td>{middle}</td><td>{least} – {most}</td></tr>{/each}</tbody>
        </table>
    {/if}
    {#if cafe.odd.length}<details><summary><b>{cafe.odd.length} {cafe.odd.length === 1 ? 'build does' : 'builds do'} not fit</b><small>Of another version of the game, or with cheats. Not counted.</small></summary>{@render reasons(cafe.odd)}</details>{/if}
    {#each [['Taken most', loved], ['Taken by nobody', unwanted]] as const as [title, list] (title)}
        {#if list.length}<details><summary><b>{title}</b><small>{list.length} {list.length === 1 ? 'card' : 'cards'}</small></summary>
            {#each list as id (id)}<button onclick={() => showCard(id)}>{nameOf(id)}{#if cafe.count.has(id)}<small>{cafe.count.get(id)} of {cafe.sound.length}</small>{/if}</button>{/each}
        </details>{/if}
    {/each}
    <details><summary><b>All builds</b><small>Open one section by section</small></summary>
        {#each cafe.list as { name, picks }, i (i)}<button disabled={!cafe.results[i]} onclick={() => show(i)}>{name}<small>{picks.length} cards</small></button>{/each}
    </details>
{:else}
    <p class="lead">Is your game there already? Take the builds its players have posted: see which cards they love, what they are left with, and whether their builds survive your changes.</p>
    <form onsubmit={(e) => { e.preventDefault(); void take(); }}><input aria-label="The game on cyoa.cafe" bind:value={link} placeholder="https://cyoa.cafe/game/…" /><button class="main" disabled={isBusy || !link.trim()}>{isBusy ? 'Looking…' : 'Take builds'}</button></form>
{/if}
{#if error || cafe.error}<p class="error" role="alert">{error || cafe.error}</p>{/if}

<h4>Players of an AI</h4>
<Players {onshow} />

{#snippet reasons(list: { at: number; lost: Refused[] }[])}
    {#each list.slice(0, 30) as { at, lost } (at)}<button onclick={() => show(at)}>{cafe.list[at].name}<small>{lost.slice(0, 3).map((one) => `${one.id ? `“${nameOf(one.id)}”: ` : ''}${whyNot(one)}`).join('; ')}{lost.length > 3 ? ` and ${lost.length - 3} more` : ''}</small></button>{/each}
{/snippet}

<script lang="ts">
    import { onMount } from 'svelte';
    import { app, choiceMap } from '$core/store/state/app.svelte';
    import type { Choice } from '$core/store/types';
    import type { Refused } from '$lib/analysis';
    import { compatSource } from '$lib/compat/session.svelte';
    import { choiceName } from '$lib/store/editor/labels';
    import { cafe, cafeGame, fetchPlayers, whyNot } from '$lib/store/editor/players.svelte';
    import { loadPlay } from '$lib/store/editor/test-play.svelte';
    import Players from './Players.svelte';
    import { showCard } from './rule.svelte';

    let { onshow }: { onshow: () => void } = $props();
    let link = $state(app.editorCafeLink ?? compatSource.value?.link ?? ''), isBusy = $state(false), error = $state('');
    const nameOf = (id: string) => (choiceMap.has(id) ? choiceName(choiceMap.get(id)!.choice as Choice) : id);
    const cards = $derived(app.rows.filter((row) => !row.isResultRow && !row.isGroupRow && !row.isInfoRow).flatMap((row) => row.objects).filter((card) => !card.isNotSelectable).map(({ id }) => id));
    const loved = $derived(cards.filter((id) => (cafe.count.get(id) ?? 0) >= cafe.sound.length / 2).sort((a, b) => cafe.count.get(b)! - cafe.count.get(a)!));
    // A handful of players leaves most cards behind.
    const unwanted = $derived(cafe.sound.length < 10 ? [] : cards.filter((id) => !cafe.count.has(id)));

    async function take() {
        isBusy = true;
        error = '';
        try { await fetchPlayers(link); } catch (e) { error = (e as Error).message; }
        isBusy = false;
    }
    function show(at: number) {
        void loadPlay(cafe.list[at].code!);
        onshow();
    }
    onMount(() => cafe.wake());
</script>

<style>
    h4 { margin:26px 0 8px; font:600 15px/1.4 system-ui; }
    .first { margin-top:4px; }
    .lead { margin:0 0 10px; font-size:13px; opacity:.85; }
    form, .bar { display:flex; align-items:center; gap:8px; margin-bottom:10px; }
    .bar span, input { flex:1; min-width:0; }
    input { height:34px; padding:0 10px; }
    button, input { border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button { min-height:34px; padding:0 12px; }
    .main { background:var(--action); color:#fff; }
    button:disabled { opacity:.5; }
    details { border-top:1px solid #8883; }
    summary { padding:9px 8px; cursor:pointer; list-style:none; }
    summary:hover, details button:hover:not(:disabled) { background:#85889430; }
    details button { display:block; width:100%; padding:5px 12px; border-radius:0; background:transparent; text-align:left; overflow-wrap:anywhere; }
    b { font-weight:600; }
    small { display:block; font-size:13px; opacity:.8; }
    .bad { box-shadow:inset 3px 0 #c62839; }
    .bad summary { padding-left:12px; }
    table { width:100%; margin:10px 0; border-collapse:collapse; font-variant-numeric:tabular-nums; }
    th { font-weight:600; text-align:right; }
    td { padding:4px 0 4px 8px; border-top:1px solid #8883; text-align:right; white-space:nowrap; }
    td:first-child, th:first-child { padding-left:0; text-align:left; white-space:normal; }
    .error { color:#a01728; }
</style>
