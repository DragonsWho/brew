<script lang="ts">
    import Icon from './Icon.svelte';
    import { app, currentComponent, currentTheme } from '$core/store/state/app.svelte';
    import { appVersion } from '$core/store/constants';
    import { t } from '$lib/store/editor/words.svelte';
    import Language from './Language.svelte';
    import GameLook from './GameLook.svelte';
    import { isTouch } from './phone.svelte';
    import Looks from './Looks.svelte';
    import type { Look } from './looks';
    import { toggleTheme } from '$core/store/styling/styling';
    import { account, allGames, connect, hasAccounts, openGame } from '$lib/store/editor/account.svelte';
    import { families } from '$lib/store/editor/families';
    import { ago, beginAnew, gameId, keepOpenGame, openGameLook } from '$lib/store/editor/drafts.svelte';

    const { start, load }: { start: (example: boolean, look?: Look, name?: string) => void; load: () => void } = $props();
    let isChoosing = $state(false), name = $state('');
    const resume = $derived(app.rows.length > 0);
    // After a reload (a phone does it by itself) nothing is open: the last game is one tap away.
    const games = $derived(allGames().filter(({ id }) => !resume || id !== gameId()));
    const last = $derived(resume ? undefined : games[0]);
    // A game and its copies are one line, opened by the last touched of them; those of the game above are among all projects.
    const here = $derived(resume ? gameId() : last?.id);
    const others = $derived(families(allGames()).filter((family) => !family.games.some(({ id }) => id === here)).map(({ games }) => ({ ...games.reduce((a, b) => b.time > a.time ? b : a), copies: games.length - 1 })).sort((a, b) => b.time - a.time));
    const count = $derived(games.length + (resume ? 1 : 0));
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
    async function begin(look?: Look, isDemo = false) {
        error = '';
        if (resume && !await beginAnew()) {
            isChoosing = false;
            error = t('There is no room to keep the open game. Save it as a file first.');
        } else start(isDemo, look, name.trim());
    }
    const demo = () => { name = ''; void begin(undefined, true); };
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
                <div class="lead"><button class="back" aria-label="Back" onclick={() => isChoosing = false}><Icon name="back" /></button><b>New project</b><span>Everything can be changed later.</span></div>
                <label class="called">Name of your CYOA<input {@attach (el) => { if (!isTouch()) el.focus(); }} maxlength="150" placeholder="You can name it later" bind:value={name} /></label>
                <div class="called">Pick a look</div>
                <Looks onpick={(look) => void begin(look)} blank={() => void begin()} />
            </div>
        {:else}
            <div class="actions">
                {#if resume || last}
                    {@const game = last ?? openGameLook()}
                    <button class="last" disabled={isLoading} onclick={goOn}>
                        <GameLook {game} isLarge />
                        <span><small>Continue editing</small><b>{game.name}</b>{#if game.note}<small>{game.note}</small>{/if}</span>
                        <i class="mdi mdi-chevron-right"></i>
                    </button>
                {/if}
                {#if others.length || count > 1 || hasAccounts && !account.isLooking}
                    <div class="others" role="group" aria-label="Other projects">
                        {#each others.slice(0, SHOWN) as game (game.id)}
                            <button disabled={isLoading} title="Open “{game.name}”" onclick={() => open(game.id)}>
                                <GameLook {game} />
                                <b>{game.name}{#if game.note}<em>{game.note}</em>{/if}</b><time>{#if game.copies}+{game.copies} {game.copies === 1 ? 'copy' : 'copies'} · {/if}{ago(game.time)}</time>
                            </button>
                        {/each}
                        {#if count > Math.min(others.length, SHOWN) + 1}<button class="link" onclick={load}>All {count} projects</button>{/if}
                        {#if account.isOn}<p class="where">Kept in your cyoa.cafe account: {account.name}</p>
                        {:else if hasAccounts && !account.isLooking}<button class="link" onclick={connect}>From your other devices: connect your cyoa.cafe account</button>{/if}
                    </div>
                {/if}
                <button onclick={() => isChoosing = true}>
                    <i class="mdi mdi-plus"></i>
                    <span>New project<small>Pick a look and write</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                <button onclick={load}>
                    <i class="mdi mdi-folder-arrow-up"></i>
                    <span>Open project<small>From a file or a draft</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                <button disabled={isLoading} onclick={demo}>
                    <i class="mdi mdi-play"></i>
                    <span>Try the demo<small>One page: every card says and does its own thing.</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                <button onclick={() => currentComponent.value = 'appInformation'}>
                    <i class="mdi mdi-format-list-bulleted"></i>
                    <span>Help &amp; instructions<small>Editor guide and changelog</small></span>
                    <i class="mdi mdi-chevron-right"></i>
                </button>
                {#if error}<p role="alert">{error}</p>{/if}
            </div>
        {/if}
        <footer>
            <span>Made by <a href="https://www.patreon.com/c/DragonsWhore" target="_blank" rel="noreferrer">DragonsWhore</a>, with Claude<br />Based on ICC+ {appVersion} · MeanDelay &amp; Wahaha303</span>
            <a href="https://github.com/DragonsWho/brew" target="_blank" rel="noreferrer">GitHub <Icon name="out" size={15} /></a>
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
    .actions { display:grid; gap:10px; }
    .actions button, .theme, .back { font:600 17px/1.35 system-ui; text-align:left; color:inherit; background:var(--tile); border:1px solid #83838940; border-radius:12px; padding:15px 20px; gap:16px; box-shadow:0 2px 5px #15121b10; transition:background .15s, border-color .15s; }
    .actions button:hover, .theme:hover, .back:hover { background:color-mix(in srgb,var(--tile),white 8%); border-color:var(--accent); }
    button:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
    .actions i { font-size:24px; }
    .actions i:last-child { margin-left:auto; color:var(--muted); font-size:19px; }
    small { display:block; margin-top:4px; font:400 14px/1.4 system-ui; color:var(--muted); }
    .others { display:grid; gap:6px; }
    .others button { min-width:0; padding:7px 14px 7px 8px; gap:12px; font-size:15px; font-weight:500; box-shadow:none; }
    .others b { flex:1; min-width:0; overflow:hidden; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
    time { flex:none; font-size:13px; font-weight:400; color:var(--muted); }
    .others .link { padding:5px 8px; background:transparent; border-color:transparent; font-size:14px; text-decoration:underline; }
    .where { margin:0; padding:5px 8px; font-size:14px; }
    em { margin-left:9px; font-style:normal; font-weight:400; color:var(--muted); }
    .actions .last { padding:12px 20px 12px 12px; }
    .last > span:not(:first-child) { flex:1; min-width:0; }
    .last b { display:block; overflow:hidden; font-size:19px; font-weight:700; text-overflow:ellipsis; white-space:nowrap; }
    .last small { margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .called { display:block; margin:18px 0 8px; font-weight:600; }
    .called input { display:block; box-sizing:border-box; width:100%; max-width:520px; height:46px; margin-top:6px; padding:0 14px; border:1px solid #83838960; border-radius:10px; background:var(--tile); color:inherit; font:500 18px system-ui; }
    .called input::placeholder { color:var(--muted); font-weight:400; opacity:1; }
    .corner { position:absolute; top:18px; right:22px; display:flex; align-items:center; gap:6px; }
    .theme { font-size:14px; padding:8px 13px; gap:8px; background:transparent; border-color:transparent; box-shadow:none; }
    footer { margin-top:22px; justify-content:space-between; gap:15px; font-size:13px; }
    .night footer, .night p { color:var(--muted); }
    a { color:inherit; text-decoration:none; }
    footer span a { font-weight:600; text-decoration:underline; }
    a:hover { text-decoration:underline; }
    @media(max-width:680px) {
        em { display:block; margin:0; overflow:hidden; font-size:13px; text-overflow:ellipsis; }
        section { max-width:420px; }
        .lead { flex-wrap:wrap; gap:4px 12px; }
        .lead span { flex-basis:100%; }
        .actions button { padding:13px; gap:10px; }
        h1 { font-size:36px; }
        header svg { width:54px; }
        header { gap:10px; margin-bottom:20px; }
        footer { font-size:11px; }
    }
</style>
