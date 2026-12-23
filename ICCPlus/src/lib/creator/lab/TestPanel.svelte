<!-- Test and balance: the play on the page section by section, test builds (test-play.svelte.ts). -->
<SideDrawer title="Test and balance" width={420} {onclose}>
    <div class="tabs" role="tablist" bind:this={tabs}>{#each TABS as [id, name] (id)}<button role="tab" aria-selected={view.tab === id} onclick={() => view.tab = id}>{name}</button>{/each}</div>
    <div class="test">
    {#if view.tab === 'ai'}<AskLogic hints={trial.notes} />
    {:else if view.tab === 'hints'}<Hints />
    {:else if view.tab === 'players'}<Players onshow={() => view.tab = 'play'} />
    {:else}
        <p class="lead first">Take cards on the page as a player would, or let the editor do it.</p>
        <div class="now">
            <span>{count ? `${count} taken` : 'Nothing is taken'}</span>
            {#if count}<button disabled={play.isBusy} onclick={clearPlay}>Clear</button>{:else if play.last}<button disabled={play.isBusy} onclick={bringBack}>Bring back</button>{/if}
            <button class="main" onclick={onpreview}>▶ {count ? 'Play from here' : 'Play'}</button>
        </div>

        <button class="wide" disabled={play.isBusy || isFilling} title="A random player goes on from here to the end" onclick={fill}>{isFilling ? 'Playing…' : count ? 'Take the rest at random' : 'Play at random'}</button>

        <h4>Test builds</h4>
        <p class="lead">Save what is taken now. Change your prices later, load it again and see whether it still works out.</p>
        {#each testBuilds() as build (build.id)}
            <div class="build" class:here={isPlayed(build)}>
                <input aria-label="Name of the test build" value={build.name} onchange={(e) => { const name = e.currentTarget.value.trim(); if (name) build.name = name; else e.currentTarget.value = build.name; }} />
                <button disabled={play.isBusy} onclick={() => load(build)}>Load</button>
                <button class="x" aria-label="Delete {build.name}" title="Delete" onclick={() => dropBuild(build.id)}>×</button>
            </div>
        {/each}
        <div class="two">
            <button disabled={!count || testBuilds().some(isPlayed)} onclick={() => keepBuild()}>+ Save this build</button>
            <button aria-expanded={isPasting} onclick={() => isPasting = !isPasting}>From a player’s code…</button>
        </div>
        {#if isPasting}<textarea rows="3" aria-label="Build code" placeholder="A build code of a player" {@attach (field) => field.focus()} oninput={(e) => paste(e.currentTarget.value)}></textarea>{/if}
        {#if note}<p class="note">{note}</p>{/if}

        <h4>Section by section
            {#if points.length > 1}<select aria-label="Points" bind:value={shown}>{#each points as point (point.id)}<option value={point.id}>{point.name || point.id}</option>{/each}</select>
            {:else if points.length}<span>{points[0].name}</span>{/if}
        </h4>
        <p class="lead">What was taken in each section, and the points left after it. Click a section to go back to it and choose something else.</p>
        <ol>
            {#each list as { row, at, cards, left, isBehind } (row.id)}
                <li class:behind={isBehind} class:here={row.id === play.stage}>
                    <button disabled={play.isBusy || !count && !play.rest} title="Show the play as it is after this section" onclick={() => { void stageTo(row); show(at); }}>
                        <span class="name">{rowName(row)}<small>{cards.length ? cards.join(', ') : isBehind ? 'not yet' : 'nothing taken'}</small></span>
                        {#if point}<span class="left" class:minus={left[point.id] < 0}><i style:width="{most ? Math.max(0, left[point.id]) / most * 100 : 0}%"></i><b>{isBehind ? '' : left[point.id]}</b></span>{/if}
                    </button>
                </li>
            {/each}
        </ol>
        {#if play.stage}<button class="wide" disabled={play.isBusy} onclick={() => stageTo()}>Go on to the end</button>{/if}
    {/if}
    </div>
</SideDrawer>

<script module lang="ts">
    // The open tab stays while the panel is closed and opened again.
    const view = $state({ tab: 'play' });
</script>
<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { rowName } from '$lib/store/editor/labels';
    import { bringBack, clearPlay, countTaken, dropBuild, isPlayed, keepBuild, loadPlay, play, sections, stageTo, testBuilds, unknownIn, whole, type TestBuild } from '$lib/store/editor/test-play.svelte';
    import AskLogic from './AskLogic.svelte';
    import Hints from './Hints.svelte';
    import Players from './Players.svelte';
    import { trial } from '$lib/store/editor/trial.svelte';
    import { authorProject, playOn } from '$lib/analysis';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose, onpreview }: { onclose: () => void; onpreview: () => void } = $props();
    const TABS = [['play', 'Play'], ['hints', 'Hints'], ['players', 'Builds'], ['ai', 'Ask your AI']];
    const count = $derived(countTaken()), list = $derived(sections());
    // Those the player looks at come first.
    const points = $derived(app.pointTypes.filter((point) => !point.editorMemory).toSorted((a, b) => Number(!!a.isNotShownPointBar) - Number(!!b.isNotShownPointBar)));
    let shown = $derived(points[0]?.id ?? '');
    const point = $derived(points.find(({ id }) => id === shown)), most = $derived(point ? Math.max(0, point.initValue ?? 0, ...list.map(({ left }) => left[point.id])) : 0);

    let tabs: HTMLElement | undefined;
    $effect(() => { if (view.tab) tabs?.scrollIntoView({ block: 'end' }); }); // each tab from its beginning
    let isPasting = $state(false), note = $state('');
    function told(code: string) {
        const lost = unknownIn(code);
        note = lost ? `${lost} ${lost === 1 ? 'card of it is' : 'cards of it are'} not in this game any more.` : '';
    }
    let isFilling = $state(false);
    async function fill() {
        isFilling = true;
        note = '';
        try { await loadPlay(await playOn(authorProject(), whole())); } catch (e) { note = (e as Error).message; }
        isFilling = false;
    }
    function load(build: TestBuild) {
        told(build.code);
        void loadPlay(build.code);
    }
    async function paste(text: string) {
        const code = text.trim();
        if (!code) return;
        if (unknownIn(code) === code.split(',').length) return void (note = 'This is not a build of this game.');
        told(code);
        await loadPlay(code);
        keepBuild();
        isPasting = false;
    }
    const show = (at: number) => document.getElementById('studio-row-' + at)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
</script>

<style>
    .test { padding:2px 16px 24px; font:14px/1.4 system-ui; }
    .lead { margin:-4px 0 8px; font-size:13px; opacity:.8; }
    .first { margin-top:0; }
    .tabs { display:flex; gap:4px; margin:0 16px 14px; padding:3px; border-radius:10px; background:#85889430; }
    .tabs button { flex:auto; min-height:30px; padding:0 8px; white-space:nowrap; background:transparent; }
    .tabs [aria-selected=true] { background:var(--input); font-weight:600; }
    h4 { display:flex; align-items:center; gap:8px; margin:20px 0 8px; font:600 14px/1.4 system-ui; }
    h4 span { opacity:.7; font-weight:400; }
    h4 select { height:28px; padding:0 8px; max-width:180px; margin-left:auto; }
    button, select, input, textarea { border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    button { min-height:34px; padding:0 12px; }
    button:hover:not(:disabled) { background:color-mix(in srgb, var(--input), currentColor 12%); }
    button:disabled { opacity:.5; }
    .now, .build, .two { display:flex; align-items:center; gap:6px; }
    .now span { flex:1; font-weight:600; }
    .main, .main:hover:not(:disabled) { background:var(--action); color:#fff; }
    .build { margin-bottom:5px; }
    .build input { flex:1; min-width:0; height:34px; padding:0 10px; background:transparent; }
    .build input:hover, .build input:focus { background:var(--input); }
    .build.here input { font-weight:600; box-shadow:inset 3px 0 var(--action); }
    .x { padding:0 10px; background:transparent; }
    .two button { flex:1; background:transparent; box-shadow:inset 0 0 0 1px #8886; }
    textarea { width:100%; margin-top:6px; padding:8px 10px; resize:vertical; }
    .note { margin:8px 0 0; }
    ol { margin:0; padding:0; list-style:none; }
    li button { display:flex; align-items:center; gap:10px; width:100%; padding:6px 10px; border-radius:0; background:transparent; border-top:1px solid #8883; text-align:left; }
    li button:disabled { opacity:1; }
    .behind { opacity:.5; }
    li.here button { box-shadow:inset 3px 0 var(--action); }
    .name { flex:1; min-width:0; }
    .name, small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    small { display:block; font-size:12.5px; opacity:.75; }
    .left { position:relative; flex:none; width:96px; height:22px; border-radius:5px; background:#85889426; overflow:hidden; }
    .left i { position:absolute; inset:0 auto 0 0; background:var(--accent); opacity:.4; transition:width .2s; }
    .left b { position:relative; display:block; padding-right:7px; text-align:right; font-weight:600; line-height:22px; }
    .minus b { color:#c62839; }
    .wide { width:100%; margin-top:8px; }
</style>
