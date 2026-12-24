<script lang="ts">
    import { app, currentComponent, currentTheme } from '$core/store/state/app.svelte';
    import { appVersion } from '$core/store/constants';
    import { lab } from './flags.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import Language from './Language.svelte';
    import Looks from './Looks.svelte';
    import type { Look } from './looks';
    import { toggleTheme } from '$core/store/styling/styling';
    import { account, allGames, connect, hasAccounts, openGame } from '$lib/store/editor/account.svelte';
    import { ago, beginAnew, gameId, gameName, keepOpenGame } from '$lib/store/editor/drafts.svelte';

    const { start, load }: { start: (example: boolean, look?: Look) => void; load: () => void } = $props();
    let isChoosing = $state(false);
    const resume = $derived(app.rows.length > 0);
    // After a reload (a phone does it by itself) nothing is open: the last game is one tap away.
    const games = $derived(lab('save-window') ? allGames().filter(({ id }) => !resume || id !== gameId()) : []);
    const last = $derived(resume ? undefined : games[0]);
    const others = $derived(resume ? games : games.slice(1));
    const SHOWN = 4;
    let isLoading = $state(false);
    let error = $state('');
    async function goOn() {
        if (resume) return start(false);
        await open(last!.id);
    }
    /** The open game is kept first. */
    async function open(id: string) {
        isLoading = true;
        error = '';
        try {
            if (!await keepOpenGame()) throw new Error(t('There is no room to keep the open game. Save it as a file first.'));
            await openGame(id);
            start(false);
        } catch (e) { error = (e as Error).message; }
        isLoading = false;
    }
    /** The open game stays among the drafts. */
    async function begin(look?: Look) {
        error = '';
        if (resume && !await beginAnew()) {
            isChoosing = false;
            error = t('There is no room to keep the open game. Save it as a file first.');
        } else start(false, look);
    }
</script>

<main class="studio-home" class:night={currentTheme.value === 'dark'}>
    <div class="corner">
        <Language />
        <button class="theme" onclick={toggleTheme}>
            <i class="mdi mdi-theme-light-dark"></i>
            {currentTheme.value === 'dark' ? 'Light theme' : 'Dark theme'}
        </button>
    </div>
    <section class:wide={isChoosing}>
        <header>
            <svg viewBox="0 0 84 58" width="74" aria-hidden="true">
                <path fill="currentColor" d="M42 53C27 41 19 33 24 22Q29 13 42 22Q55 13 60 22C65 33 57 41 42 53M20 28Q9 20 1 25Q6 9 21 7Q14 14 24 17ZM64 28Q75 20 83 25Q78 9 63 7Q70 14 60 17ZM29 15Q22 11 27 1Q28 10 39 17ZM55 15Q62 11 57 1Q56 10 45 17Z"/>
            </svg>
            <div>
                <h1>CYOA <span>Brew</span></h1>
                <p>Interactive CYOA Creator</p>
            </div>
        </header>
        {#if isChoosing}
            <div class="choosing">
                <div class="lead"><button class="back" aria-label="Back" onclick={() => isChoosing = false}>←</button><b>Pick a look</b><span>Everything can be changed later.</span></div>
                <Looks onpick={(look) => void begin(look)} blank={() => void begin()} />
            </div>
        {:else}
        <div class="workspace">
            <div class="actions">
                {#if resume || last}
                    <button disabled={isLoading} onclick={goOn}>
                        <i class="mdi mdi-pencil"></i>
                        <span>Continue editing<small class="name">{last ? last.name : gameName()}</small></span>
                        <i class="mdi mdi-chevron-right"></i>
                    </button>
                {/if}
                {#if others.length || hasAccounts && !account.isOn}
                    <div class="others" role="group" aria-label="Other projects">
                        {#each others.slice(0, SHOWN) as game (game.id)}
                            <button disabled={isLoading} title="Open “{game.name}”" onclick={() => open(game.id)}>
                                <span class="look" style:background={game.colors[0]} style:color={game.colors[2]}><span style:background={game.colors[1]}>Aa</span></span>
                                <b>{game.name}</b><time>{ago(game.time)}</time>
                            </button>
                        {/each}
                        {#if others.length > SHOWN}<button class="link" onclick={load}>All {games.length + (resume ? 1 : 0)} projects</button>{/if}
                        {#if hasAccounts && !account.isOn}<button class="link" onclick={connect}>From your other devices: connect your cyoa.cafe account</button>{/if}
                    </div>
                {/if}
                <button onclick={() => lab('new-page') ? isChoosing = true : void begin()}>
                    <i class="mdi mdi-plus"></i>
                    <span>New project<small>{lab('new-page') ? 'Pick a look and write' : 'Start with a blank row'}</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                <button onclick={load}>
                    <i class="mdi mdi-folder-arrow-up"></i>
                    <span>Open project<small>From a file or a draft</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                <button onclick={() => currentComponent.value = 'appInformation'}>
                    <i class="mdi mdi-format-list-bulleted"></i>
                    <span>Help &amp; instructions<small>Editor guide and changelog</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                {#if error}<p role="alert">{error}</p>{/if}
            </div>
            {#if !resume && lab('first-row')}
                <button class="demo" onclick={() => start(true)}>
                    <svg viewBox="0 0 360 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                        <defs>
                            <linearGradient id="dusk" x2="0" y2="1">
                                <stop stop-color="#171529"/><stop offset=".55" stop-color="#81394f"/><stop offset=".85" stop-color="#ff9571"/>
                            </linearGradient>
                            <path id="pine" d="M0 0L-4 15L-2 14L-8 26L-4 25L-12 40H12L4 25L8 26L2 14L4 15Z"/>
                        </defs>
                        <rect width="360" height="160" fill="url(#dusk)"/>
                        {#each Array(65) as _, i}
                            <circle cx={i * 83 % 360} cy={i * i * 23 % 93} r={i % 5 ? .55 : 1} fill="#ffeadd"/>
                        {/each}
                        <circle cx="217" cy="69" r="47" fill="#ffac91" opacity=".13"/>
                        <circle cx="217" cy="69" r="38" fill="#ffd6b7"/>
                        <path fill="#a14e61" d="M0 63L69 89L119 59L165 91L189 79L215 95L287 54L360 80V120H0Z"/>
                        <path fill="#512a46" d="M0 67L56 55L145 106L184 96L218 109L301 73L360 42V124H0Z"/>
                        <path fill="#e18b86" d="M0 115H360V160H0Z"/>
                        <path fill="#ffdcc3" d="M180 118H240L201 121L252 127L189 128L230 136L134 146L195 133L161 128L221 126Z"/>
                        {#each [0,1] as side}
                            <g transform={side ? 'translate(360 0) scale(-1 1)' : ''} fill="#201a31">
                                <path d="M0 90L170 117L64 127L144 141L210 160H0Z"/>
                                {#each Array(24) as _, i}
                                    {@const size = (25 - i) * (1 + i % 4) / 40}
                                    <use href="#pine" transform={'translate(' + i*6 + ' ' + (110 + i*.3 - size*40) + ') scale(' + size + ')'}/>
                                {/each}
                            </g>
                        {/each}
                        <path fill="#131321" d="M0 108L84 134L208 160H0ZM360 113L293 142L202 160H360Z"/>
                    </svg>
                    <span>Try the demo <i class="mdi mdi-play"></i><small>{lab('demo-game') ? 'One page: every card says and does its own thing.' : 'Play a scene, then edit its choices.'}</small></span>
                </button>
            {/if}
        </div>
        {/if}
        <footer>
            <span>Made by <a href="https://www.patreon.com/c/DragonsWhore" target="_blank" rel="noreferrer">DragonsWhore</a>, with Claude<br />Based on ICC+ {appVersion} · MeanDelay &amp; Wahaha303</span>
            <a href="https://github.com/dragonswho/cafeicc" target="_blank" rel="noreferrer">GitHub ↗</a>
        </footer>
    </section>
</main>

<style>
    main { min-height:100dvh; background:#999; color:#1b1d23; display:grid; place-items:center; padding:76px 22px; font:15px/1.45 system-ui,sans-serif; --tile:#c4c6cb; --muted:#454953; --accent:#9a122a; }
    .night { background:#121213; color:#eeeef0; --tile:#242425; --muted:#b5b5bb; --accent:#ff3048; }
    section { width:min(100%,760px); }
    .wide { width:min(100%,880px); }
    .lead { display:flex; align-items:baseline; gap:12px; margin-bottom:12px; font-size:19px; }
    .lead span { font-size:15px; color:var(--muted); }
    .back { padding:5px 12px; }
    .choosing { --action:#454955; --looks:158px; }
    .choosing :global(.moods) { max-width:380px; }
    header, .actions button, .theme, .back, footer { display:flex; align-items:center; }
    header { gap:16px; margin-bottom:30px; }
    header svg, h1 span { color:var(--accent); }
    h1 { font:750 46px/1.1 system-ui; letter-spacing:-2.5px; margin:0; }
    p { margin:3px 0 0; font-size:16px; }
    .workspace { display:flex; gap:18px; }
    .actions { flex:1; display:grid; gap:10px; }
    .actions button, .theme, .demo, .back { font:600 17px/1.35 system-ui; text-align:left; color:inherit; background:var(--tile); border:1px solid #83838940; border-radius:12px; padding:15px 20px; gap:16px; box-shadow:0 2px 5px #15121b10; transition:background .15s, border-color .15s; }
    .actions button:hover, .theme:hover, .demo:hover, .back:hover { background:color-mix(in srgb,var(--tile),white 8%); border-color:var(--accent); }
    button:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
    .actions i { font-size:24px; }
    .actions i:last-child { margin-left:auto; color:var(--muted); font-size:19px; }
    small { display:block; margin-top:4px; font:400 14px/1.4 system-ui; color:var(--muted); }
    .others { display:grid; gap:6px; }
    .others button { min-width:0; padding:7px 14px 7px 8px; gap:12px; font-size:15px; font-weight:500; box-shadow:none; }
    .others b { flex:1; min-width:0; overflow:hidden; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
    time { flex:none; font-size:13px; font-weight:400; color:var(--muted); }
    .others .link { padding:5px 8px; background:transparent; border-color:transparent; font-size:14px; text-decoration:underline; }
    .look, .look span { display:grid; place-items:center; }
    .look { flex:none; width:44px; height:34px; border-radius:7px; box-shadow:inset 0 0 0 1px #8886; font:600 12px system-ui; }
    .look span { width:29px; height:21px; border-radius:4px; }
    .demo { width:44%; display:grid; grid-template-rows:1fr auto; overflow:hidden; padding:0; gap:0; }
    .demo svg { width:100%; height:100%; min-height:142px; }
    .demo span { padding:14px 19px 17px; }
    .demo i { float:right; font-size:21px; }
    .corner { position:absolute; top:18px; right:22px; display:flex; align-items:center; gap:6px; }
    .theme { font-size:14px; padding:8px 13px; gap:8px; background:transparent; border-color:transparent; box-shadow:none; }
    footer { margin-top:22px; justify-content:space-between; gap:15px; font-size:13px; }
    .night footer, .night p { color:var(--muted); }
    a { color:inherit; text-decoration:none; }
    footer span a { font-weight:600; text-decoration:underline; }
    .name { max-width:260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    a:hover { text-decoration:underline; }
    @media(max-width:680px) {
        section { max-width:420px; }
        .lead { flex-wrap:wrap; gap:4px 12px; }
        .lead span { flex-basis:100%; }
        .workspace { flex-direction:column; }
        .demo { width:100%; }
        .demo svg { height:122px; min-height:0; }
        .actions button { padding:13px; gap:10px; }
        h1 { font-size:36px; }
        header svg { width:54px; }
        header { gap:10px; margin-bottom:20px; }
        footer { font-size:11px; }
    }
</style>
