<!-- The menu of the project (lab next-menu): where to go in the game, and the four things that are about all of it. Each opens one panel. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && shell.isMenu) shell.isMenu = false; }} />
{#if hasTab}<button class="tab menu-tab" aria-label="Menu" aria-expanded={shell.isMenu} onclick={() => shell.isMenu = !shell.isMenu}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>{/if}
{#if shell.isMenu}
    <button class="behind" class:none={isPicking} tabindex="-1" aria-label="Close the menu" onclick={() => shell.isMenu = false}></button>
    <nav class="project-menu at-{panelSide()}" class:own={isOwn()} class:finding={isFinding || isPicking} class:picking={isPicking} aria-label="Project">
        <div class="first">
        <header>
            <button class="home" onclick={() => { shell.isMenu = false; currentComponent.value = 'appMain'; }}>CYOA <span>Brew</span></button>
            {#if hasUndo}
                <button class="small" disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo" onclick={undo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L4 9L9 14M4 9H14a5.500 5.500 0 0 1 0 11h-3"/></svg></button>
                <button class="small" disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo" onclick={redo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L20 9L15 14M20 9H10a5.500 5.500 0 0 0 0 11h3"/></svg></button>
            {/if}
        </header>
        {#each items as id (id)}
            {#if id === 'play'}<button class="item play" onclick={() => { shell.isMenu = false; onplay(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={TOOLS.play.path}/></svg>Play as a reader</button>
            {:else if id !== 'sections'}
                {@const { name, what, path } = PANELS.find((one) => one.id === id) ?? TOOLS[id]}
                <button class="item" aria-pressed={panel === id} onclick={() => { if (id === 'find') { shell.isMenu = false; shell.isFinding = true; } else show(id as Panel); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg><span>{t(name)}<small>{t(what)}</small></span></button>
            {/if}
        {/each}
        </div>
        {#if isPicking || items.includes('sections')}
        <div class="places">
        <h3>Sections{#if app.rows.some((row) => row.objects.length)}<button class="every" onclick={() => { if (opened.size) opened.clear(); else for (const row of app.rows) opened.add(row); }}>{opened.size ? 'Fold all' : 'Show all cards'}</button>{/if}</h3>
        <input type="search" placeholder="Find a section or a card…" aria-label="Find a section or a card" bind:value={query} onfocus={() => isFinding = isNarrow()} onblur={() => isFinding = !!query.trim() && isNarrow()} />
        <div class="list">
            {#if found}
                {#each found.slice(0, 40) as hit, i (i)}{@const choice = hit.isRow ? undefined : choiceMap.get(hit.id)?.choice as Choice | undefined}
                    {#if choice}{@render card(choice, hit.where)}{:else}<button onclick={() => go(hit.id)}><small>{hit.isRow ? '§' : ''}</small><span>{hit.name}{#if hit.where}<em>{hit.where}</em>{/if}</span></button>{/if}
                {:else}<p>Nothing with “{query.trim()}”.</p>{/each}
                {#if found.length > 40}<p>and {found.length - 40} more</p>{/if}
            {:else}
                {#each app.rows as row, i (row)}
                    {@const isOpen = opened.has(row)}
                    <div class="section" class:onto={over === i}>
                        <button class="fold" class:is-open={isOpen} disabled={!row.objects.length} aria-expanded={isOpen} aria-label="Cards of {rowName(row)}" onclick={() => fold(row)}><i></i></button>
                        <button class="go" draggable="true" title={isPicking ? undefined : t('Go there; drag it to another place')} onclick={() => { if (isPicking) fold(row); else go(row.id); }} ondragstart={() => from = i} ondragend={() => from = over = undefined}
                            ondragover={(e) => { if (from === undefined) return; e.preventDefault(); over = i; }} ondrop={(e) => { e.preventDefault(); if (from !== undefined && from !== i) moveRow(from, i > from ? i + 1 : i); from = over = undefined; }}><small>{i + 1}</small><span>{rowName(row)}</span></button>
                    </div>
                    {#if isOpen}{@const isAmongPictures = row.objects.some(({ image }) => image)}{#each row.objects as choice (choice)}{@render card(choice, undefined, isAmongPictures)}{/each}{/if}
                {/each}
                {#if !isPicking}<button class="new" onclick={() => { shell.isMenu = false; onnew(); }}><small>+</small><span>New section</span></button>{/if}
            {/if}
        </div>
        </div>
        {:else}<div class="places"></div>{/if}
        <footer>
            {#if taken}<button onclick={clearPlay} title="What you took while trying the game out">{taken} taken: clear</button>{/if}
            <button onclick={() => open(location.pathname + '?demo', '_blank')} title="The demo in a new tab: copy a section there, paste it here">Examples</button>
            <button onclick={toggleTheme}>{currentTheme.value === 'dark' ? 'Light editor' : 'Dark editor'}</button>
            <button onclick={() => show('settings')}>Settings</button>
            <Language />
            {#if isOwn()}<button onclick={() => show('arrange')} title="The toolbar, this menu, the side of the panels">Arrange</button>{/if}
            {#if labEnabled && !isNext}<button onclick={() => { shell.isMenu = false; labPanel.isOpen = true; }}>Lab</button>{/if}
        </footer>
    </nav>
{/if}

{#snippet card(choice: Choice, where?: string, isAmongPictures = false)}
    <button class="one" data-pick={choice.id} onclick={() => go(choice.id)}>{#if choice.image}{#key choice.image}<u {@attach thumb(choice, choice.image)}></u>{/key}{:else if isAmongPictures}<u class="none"></u>{/if}<span>{choiceName(choice)}{#if where}<em>{where}</em>{/if}</span></button>
{/snippet}

<script module lang="ts">
    import { SvelteSet } from 'svelte/reactivity';
    const opened = new SvelteSet<Row>(); // stays while the page is open
</script>
<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import Language from './Language.svelte';
    import { app, choiceMap, currentComponent, currentTheme } from '$core/store/state/app.svelte';
    import { toggleTheme } from '$core/store/styling/styling';
    import { history, redo, undo } from '$lib/store/editor/history.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import { moveRow } from '$lib/store/editor/rows';
    import { clearPlay, countTaken } from '$lib/store/editor/test-play.svelte';
    import { bar, isOwn, TOOLS } from './bar.svelte';
    import { findPlaces, goTo } from './find';
    import { isNext, labEnabled, labPanel } from './flags.svelte';
    import { isNarrow } from './phone.svelte';
    import { cardPick } from './price.svelte';
    import { rule } from './rule.svelte';
    import { thumb } from './thumbs';
    import { panelSide, PANELS, shell, type Panel } from './shell.svelte';

    let { panel, show, onplay, onnew, hasBar }: { panel?: Panel; show: (panel: Panel) => void; onplay: () => void; onnew: () => void; hasBar: boolean } = $props();
    let query = $state(''), isFinding = $state(false); // on a phone the list needs the room
    let from = $state<number>(), over = $state<number>();
    const taken = $derived(shell.isMenu ? countTaken() : 0);
    const found = $derived(query.trim() ? findPlaces(query) : undefined);
    const fold = (row: Row) => { if (!opened.delete(row)) opened.add(row); };
    // Cards are being chosen, for a requirement or for what a card takes: a click in the list chooses, the page stays in reach.
    const isPicking = $derived(!!rule.data || !!cardPick.open);
    let wasPicking = false;
    $effect(() => {
        if (wasPicking && !isPicking) shell.isMenu = false;
        wasPicking = isPicking;
    });
    function go(id: string) {
        shell.isMenu = false;
        goTo(id);
    }
    // What it has; with a toolbar of one's own that is chosen, too.
    const items = $derived(isOwn() ? bar.menu : ['play', ...PANELS.map(({ id }) => id), 'sections']);
    const hasTab = $derived(!isOwn() && !hasBar), hasUndo = $derived(isOwn() ? !bar.tools.includes('undo') : !hasBar);
</script>

<style>
    * { box-sizing:border-box; }
    .tab { position:fixed; z-index:50; left:0; top:calc(50% - 22px); display:grid; place-items:center; width:33px; height:44px; border:0; border-radius:0 9px 9px 0; color:var(--ink); background:var(--panel); box-shadow:1px 1px 6px #0003; }
    .behind { position:fixed; inset:0; z-index:64; border:0; background:#0003; }
    nav { position:fixed; z-index:65; inset:0 auto var(--under, 0px) 0; width:min(300px, 88vw); display:flex; flex-direction:column; padding:10px 10px 0; color:var(--ink); background:var(--panel); box-shadow:4px 0 18px #0003; font:500 14px/1.35 system-ui; overflow:auto; overscroll-behavior:contain; }
    nav button { border:0; border-radius:8px; background:transparent; color:inherit; font:inherit; }
    nav button:hover:not(:disabled) { background:#85889430; }
    svg { flex:none; width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    header { display:flex; gap:2px; margin-bottom:6px; }
    .home { flex:1; padding:0 10px; text-align:left; font:750 18px system-ui !important; letter-spacing:-.5px; }
    .home span { color:var(--accent); }
    .small { display:grid; place-items:center; width:38px; height:38px; }
    .small:disabled { opacity:.35; }
    .item { display:flex; align-items:center; gap:13px; min-height:46px; padding:4px 10px; text-align:left; }
    .item[aria-pressed=true] { background:#85889448; }
    .play { background:var(--action) !important; color:#fff !important; margin-bottom:6px; }
    .item small { display:block; font-weight:400; font-size:12.5px; opacity:.75; }
    .finding :is(.item, header, footer) { display:none; }
    h3 { margin:14px 10px 6px; font:600 13px system-ui; opacity:.75; }
    input { flex:none; height:36px; margin:0 0 4px; padding:0 11px; border:0; border-radius:8px; background:var(--input); color:inherit; font:14px system-ui; }
    .places { flex:1 0 auto; display:flex; flex-direction:column; }
    .first { display:flex; flex-direction:column; }
    .list button { display:flex; align-items:baseline; gap:8px; width:100%; min-height:34px; padding:7px 10px; text-align:left; font-weight:400; }
    .list small { flex:none; width:18px; font-size:12px; opacity:.6; }
    .list span { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .finding:not(.picking) h3 { display:none; }
    .list em { margin-left:8px; font-style:normal; font-size:12.5px; opacity:.6; }
    .list .go { flex:1; min-width:0; }
    .list .fold { flex:none; display:grid; place-items:center; width:26px; padding:0; }
    .fold i { width:7px; height:7px; border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(-45deg); opacity:.7; transition:transform .12s; }
    .fold.is-open i { transform:rotate(45deg); }
    .fold:disabled { visibility:hidden; }
    .section { display:flex; }
    .section .go { padding-left:4px; }
    .list .one { align-items:center; gap:9px; min-height:32px; padding:3px 10px 3px 30px; }
    .one u { flex:none; width:36px; height:26px; border-radius:4px; background:#8883 center / cover no-repeat; }
    .one u.none { background:none; }
    .every { float:right; padding:2px 8px !important; font:400 12.5px system-ui !important; }
    @media (min-width:651px) { .behind.none { display:none; } }
    .picking { box-shadow:4px 0 18px #0005; }
    .onto { box-shadow:inset 0 2px var(--action); }
    .new { opacity:.75; }
    p { margin:6px 12px; font-weight:400; opacity:.75; }
    footer { position:sticky; bottom:0; display:flex; flex-wrap:wrap; gap:2px; margin:10px -10px 0; padding:6px 8px calc(8px + env(safe-area-inset-bottom)); border-top:1px solid #8884; background:var(--panel); }
    footer button { height:36px; padding:0 10px; font-size:13px; }
    /* The arranged frame: where the panels open, over the game, above the bar with the points. */
    .own { bottom:max(var(--foot, 0px), var(--under, 0px)); }
    .own.at-right { left:auto; right:0; box-shadow:-4px 0 18px #0003; --from:40px; }
    @media (min-width:651px) {
        .own.at-top { right:0; bottom:auto; width:auto; max-height:70vh; display:grid; grid-template-columns:290px 1fr; column-gap:24px; box-shadow:0 4px 18px #0003; }
        .own.at-top footer { grid-column:1 / -1; }
        .own.at-top .list { columns:240px; }
        .own.at-top input { max-width:480px; }
    }
    @media (max-width:650px) { .list .one { min-height:42px; } .list .fold { width:40px; } .list button { min-height:42px; } }
    @media (prefers-reduced-motion:no-preference) {
        nav { animation:in .16s ease-out; }
        @keyframes in { from { transform:translateX(var(--from, -40px)); opacity:0; } }
    }
</style>
