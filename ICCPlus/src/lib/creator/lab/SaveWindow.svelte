<!-- Keep the game, open another one, give it to players. -->
<SideDrawer title={isEmpty ? 'Open' : 'Save and open'} onclose={close}>
    <div class="all">
        {#if !isEmpty}
            <button class="main" onclick={saveToDisk}>Save the project file</button>
            <p>All of your game in one file, pictures as you gave them{sizes ? ` – ${mega(sizes.all)}` : ''}. Keep it where you keep what matters.</p>
        {/if}
        <label class="main" class:second={!isEmpty}>Open a file…<input type="file" accept=".json, .zip" onchange={async (e) => { const { files } = e.currentTarget; if (files?.length) await open(() => loadFromDisk(files)); (e.target as HTMLInputElement).value = ''; }} /></label>
        {#if error}<p class="error" role="alert">{error}{#if anyway} <button class="link" onclick={() => { const go = anyway!; anyway = undefined; error = ''; void go(); }}>Open the other game anyway</button>{/if}</p>{/if}

        {#if !isEmpty}
            <h4>This game</h4>
            <GameName hasNote={!compatSource.value} />
            <div class="now">
                <span>{drafts.isBusy ? 'Keeping…' : isPassing ? 'An earlier state, opened as a copy. It is kept once you change it' : isKept ? `Kept ${ago(drafts.saved, now)}` : gameId() === DEMO ? 'The demo is not kept by itself' : 'Not kept yet'}</span>
                <button class="small" disabled={drafts.isBusy} onclick={() => { error = ''; void keepDraft(true); }}>Keep now</button>
            </div>
            {#if drafts.failed}<p class="error" role="alert">There is no room for this game in the browser. Save the project file.</p>{/if}
            {#if !compatSource.value}
                {#if isAside}
                    <form class="aside" onsubmit={(e) => { e.preventDefault(); void copy(); }}>
                        <input {@attach (el) => el.focus()} aria-label="What is this copy?" placeholder="What is this copy? “Before the new ending”" maxlength="80" bind:value={aside} onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); isAside = false; } }} />
                        <button class="small go">Save</button><button type="button" class="x" aria-label="Cancel" onclick={() => isAside = false}><Icon name="x" /></button>
                    </form>
                    <p>The copy goes to the list below as a game of its own. You go on in this one.</p>
                {:else}<button class="wide" onclick={() => { aside = ''; isAside = true; }}><Icon name="copy" /> Save a separate copy…</button>{/if}
            {/if}
            {#if earlier.length}
                <details class="versions">
                    <summary>Versions of this game</summary>
                    <ul>
                        {#each earlier as { time, what, isVisit, isMine, open: go } (time)}
                            <li class:mine={isMine}><span><b>{when(time)}</b><small>{[isMine && 'Saved by you', isVisit && 'Before this visit', what].filter(Boolean).join(' · ')}</small></span><button class="small" title={compatSource.value ? undefined : 'Opens as a copy'} disabled={isOpening} onclick={() => open(go, true)}>Open</button></li>
                        {/each}
                    </ul>
                </details>
            {/if}
        {/if}

        <h4>All games</h4>
        {#if hasAccounts}
            {#if account.isOn}
                <div class="now"><span>{account.step || (compatSource.value ? 'This game keeps its own engine and stays in this browser' : account.time ? `In your account ${ago(account.time, now)}` : `Connected to ${account.name}`)}</span><button class="link" onclick={disconnect}>Disconnect</button></div>
            {:else}
                <button class="wide" onclick={connect}>Keep them in your cyoa.cafe account</button>
                <p>Then they are on all your devices. Pictures go there lighter.</p>
            {/if}
            {#if account.error}<p class="error" role="alert">{account.error}</p>{/if}
            {#if account.isBehind && !isEmpty}
                <div class="error" role="alert">
                    Your account has a newer state of this game, from another device.
                    <div class="two"><button class="small" onclick={() => open(() => openFromAccount(gameId()), true)}>Open the newer one</button><button class="small" onclick={keepAsCopy}>Keep mine as a copy</button></div>
                </div>
            {/if}
        {/if}
        {#if shown.length > MANY}<input class="search" type="search" placeholder="Find a game…" aria-label="Find a game" bind:value={query} />{/if}
        <ul class="games">
            {#if query.trim() && shown.length > MANY}
                {#each found as draft (draft.id)}{@render line(draft)}{:else}<li><p>Nothing with “{query.trim()}”.</p></li>{/each}
            {:else}
                {#each groups as { key, games: [first, ...copies] } (key)}
                    {@render line(first, undefined, copies.length ? key : undefined, copies.length)}
                    {#if copies.length && unfolded.has(key)}{#each copies as draft (draft.id)}{@render line(draft, first)}{/each}{/if}
                {/each}
            {/if}
        </ul>
        <p>{shown.length || !isEmpty ? `Kept by themselves while you work.${account.isOn ? '' : ' Clearing the data of the browser deletes them.'}` : 'Nothing yet. What you make is kept here by itself.'}</p>

        {#if !isEmpty}
            <h4>For players</h4>
            {#if problems.length}
                <details class="problems" open={isBad}>
                    <summary>{problems.length} {problems.length === 1 ? 'thing' : 'things'} to look at first</summary>
                    {#each problems.slice(0, isLong ? undefined : 6) as problem, i (i)}
                        <button onclick={() => showCard(problem.id)}><b>{problem.name}</b><small>{problem.text}</small></button>
                    {/each}
                    {#if problems.length > 6 && !isLong}<button class="link" onclick={() => isLong = true}>and {problems.length - 6} more</button>{/if}
                </details>
            {/if}
            {#if sizes?.pictures && !compatSource.value}
                <label class="check"><input type="checkbox" bind:checked={isLight} /><span>Lighter pictures<small>Not larger than the game shows them, as AVIF. Your project keeps its own.</small></span></label>
            {/if}
            {#if !compatSource.value}
                <button class="cover" onclick={() => dialog = 'cover'}>
                    <span class="card">{#if app.editorCover}<img src={app.editorCover} alt="" />{/if}</span>
                    <span><b>Cover</b><small>{app.editorCover ? 'For the card of your game on cyoa.cafe' : 'None yet. The card of your game on cyoa.cafe needs one'}</small></span>
                    <Icon name="right" />
                </button>
            {/if}
            {#if hasAccounts}
                <button class="main" disabled={!!step || !!publishing.step} onclick={onCafe}>{publishing.step || (published ? 'Publish the changes' : 'Publish on cyoa.cafe')}</button>
                {#if publishing.step}<div class="bar"><div style:width="{publishing.part * 100}%"></div></div>{/if}
                {#if publishing.error}<p class="error" role="alert">{publishing.error}</p>{/if}
                {#if published}<p>Published {ago(published.time)}: <a href={published.url} target="_blank" rel="noopener">{published.url.replace(/^https?:\/\/|\/$/g, '')}</a></p>{/if}
            {/if}
            <button class={hasAccounts ? 'wide' : 'main'} disabled={!!step || !!publishing.step} onclick={publish}>{step || 'Make the web page (.zip)'}</button>
            {#if step}<div class="bar"><div style:width="{part * 100}%"></div></div>{/if}
            <p>{hasAccounts ? 'The .zip is for any other host.' : 'Upload it to cyoa.cafe or any other host.'}</p>
            {#if !compatSource.value}<button class="wide" onclick={() => dialog = 'page'}>Loading screen and tab</button>{/if}
        {/if}

        <details class="more">
            <summary>More</summary>
            <OpenFromCafe />
            {#if !isEmpty}<button class="wide" onclick={() => exportZip()}>Save the project with pictures as files (.zip)</button>{/if}
            <button class="wide" onclick={() => dialog = 'slots'}>Numbered save slots</button>
        </details>
    </div>
</SideDrawer>
{#snippet line(draft: Draft, first?: Draft, family?: string, count = 0)}
    {@const there = account.list.find(({ id }) => id === draft.id)}
    {@const isHere = draft.id === gameId() && !isEmpty}
    {@const game = isHere ? { ...draft, ...openGameLook() } : draft}
    {@const left = drafts.leaving.find((one) => one.draft.id === draft.id)}
    <li class:here={isHere} class:copy={first} class:left>
        {#if left}
            <span role="status">“{first ? copyName(draft, first) : fullName(draft)}” is deleted</span>
            <button class="small" disabled={isOpening} onclick={() => restore(draft.id)}>Bring back</button>
            <i class="time" style:animation-duration="{LEAVE}ms" style:animation-delay="{left.until - LEAVE - Date.now()}ms"></i>
        {:else}
            <button class="game" aria-label="Open {fullName(game)}" aria-current={isHere} disabled={isOpening} onclick={() => { if (!isHere) void open(() => openGame(draft.id), true); }}>
                <GameLook {game} />
                <span><b>{first ? copyName(game, first) : game.name}</b>{#if game.note && game.name !== first?.name}<em>{first ? game.name : game.note}</em>{/if}<small>{#if there}<svg class="cloud" viewBox="0 0 24 24" role="img" aria-label="in your account"><path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 9.2 4.5 4.5 0 0 0 7 18z"/></svg> {/if}{isHere ? 'open now' : ago(draft.time, now)} · {draft.cards} {draft.cards === 1 ? 'card' : 'cards'} · {mega(draft.bytes)}</small></span>
            </button>
            {#if !isHere && isOfOpen(draft)}<button class="x" aria-label="Compare the open game with {fullName(game)}" title="What is different from the open one" onclick={() => compared = draft}><Icon name="compare" /></button>{/if}
            {#if family}<button class="x many" aria-expanded={unfolded.has(family)} title="Copies of this game" onclick={() => { if (!unfolded.delete(family)) unfolded.add(family); }}>{count} {count === 1 ? 'copy' : 'copies'} <Icon name={unfolded.has(family) ? 'less' : 'more'} size={15} /></button>{/if}
            <button class="x" class:sure={sure === draft.id} aria-label="Delete {fullName(game)}" title="Delete" onblur={() => sure = ''} onclick={() => { if (sure !== draft.id) sure = draft.id; else { sure = ''; void remove(draft, family); } }}>{#if sure === draft.id}{there ? 'Delete everywhere?' : 'Delete?'}{:else}<Icon name="x" />{/if}</button>
        {/if}
    </li>
{/snippet}
{#if dialog === 'page'}<LoaderPanel onclose={() => dialog = ''} />
{:else if dialog === 'cover'}<CoverPanel onclose={() => dialog = ''} />
{:else if dialog === 'slots'}<AppSaveLoad open={true} onclose={() => { dialog = ''; if (app.rows !== was) close(); }} />{/if}
{#if compared}<ComparePanel id={compared.id} openName={nameHere()} otherName={fullName(compared)} onclose={() => compared = undefined} />{/if}

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { onMount, untrack } from 'svelte';
    import { SvelteSet } from 'svelte/reactivity';
    import { app } from '$core/store/state/app.svelte';
    import { compatSource } from '$lib/compat/session.svelte';
    import { checkGame, type Problem } from '$lib/store/editor/check-game';
    import { exportWithViewer, exportZip, saveToDisk } from '$lib/store/editor/download';
    import { ago, bringBack, closeGame, DEMO, drafts, fullName, gameId, keepDraft, keepOpenGame, LEAVE, letGo, lookOnly, newVisit, noteGame, openGameLook, putAside, type Draft } from '$lib/store/editor/drafts.svelte';
    import { openVersion, versionsOf, type Version } from '$lib/store/editor/versions';
    import { copyName, families } from '$lib/store/editor/families';
    import { account, allGames, connect, disconnect, hasAccounts, holdBack, openGame, keepAsCopy, openFromAccount, sendAll } from '$lib/store/editor/account.svelte';
    import { loadFromDisk } from '$lib/store/editor/import-export';
    import { publishedAs, publishing, publishOnCafe } from '$lib/store/editor/publish.svelte';
    import { pictureBytes } from '$lib/store/editor/lighten';
    import AppSaveLoad from '../AppSaveLoad.svelte';
    import ComparePanel from './ComparePanel.svelte';
    import CoverPanel from './CoverPanel.svelte';
    import GameLook from './GameLook.svelte';
    import GameName from './GameName.svelte';
    import Icon from './Icon.svelte';
    import LoaderPanel from './LoaderPanel.svelte';
    import OpenFromCafe from './OpenFromCafe.svelte';
    import { showCard } from './rule.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose, onopen }: { /** `isOpened`: with another game. */ onclose: (isOpened: boolean) => void; /** Another game is on the page, the panel stays. */ onopen: () => void } = $props();
    const was = untrack(() => app.rows);
    const close = () => onclose(app.rows !== was);
    let dialog = $state<'' | 'page' | 'slots' | 'cover'>('');
    let isLight = $state(true);
    let isLong = $state(false);
    let sure = $state(''); // asked once more before it goes
    let error = $state('');
    let anyway = $state.raw<() => unknown>();
    let step = $state('');
    let part = $state(0);
    let published = $state.raw(publishedAs(gameId()));
    let sizes = $state.raw<{ all: number; pictures: number }>();
    let problems = $state.raw<Problem[]>([]);

    const isEmpty = $derived(!app.rows.length);
    const isKept = $derived(drafts.saved > 0 && drafts.list.some(({ id }) => id === gameId()));
    const isBad = $derived(problems.some(({ kind }) => kind === 'never' || kind === 'gone'));
    // What was deleted keeps its place until it can no longer be brought back: nothing moves under the mouse.
    const shown = $derived([...allGames(), ...drafts.leaving.filter(({ isGone }) => !isGone).map(({ draft }) => draft)].sort((a, b) => b.time - a.time));
    const groups = $derived(families(shown));
    const unfolded = new SvelteSet<string>();
    const familyOf = (id: string) => groups.find(({ games }) => games.some((game) => game.id === id));
    const isOfOpen = (draft: Draft) => !isEmpty && !compatSource.value && !!familyOf(draft.id)?.games.some(({ id }) => id === gameId());
    let compared = $state.raw<Draft>();
    const nameHere = () => fullName(openGameLook());
    // The open one is always to be seen, also as a copy; unfolded it stays so.
    $effect(() => {
        const family = isEmpty ? undefined : familyOf(gameId());
        if (family && family.games[0].id !== gameId()) unfolded.add(family.key);
    });
    const MANY = 8;
    let query = $state('');
    const found = $derived(shown.filter((game) => fullName(game).toLowerCase().includes(query.trim().toLowerCase())));
    /** An earlier state is open: its list is that of the game it is from. */
    const isPassing = $derived(!isEmpty && drafts.passing?.id === gameId());
    const listOf = $derived(isEmpty ? '' : isPassing ? drafts.passing!.from : gameId());
    let isAside = $state(false), aside = $state(''), isOpening = $state(false);
    async function copy() {
        error = '';
        isAside = false;
        try {
            await putAside(aside);
            unfolded.add(app.editorGameOf ?? gameId());
            void sendAll();
        } catch (e) { console.error(e); error = t('There is no room for this game in the browser. Save the project file.'); }
    }
    let wasOpen = ''; // when it was deleted
    /** The open one, too: then nothing is open. */
    async function remove(draft: Draft, family?: string) {
        const isOpen = draft.id === gameId() && !isEmpty;
        if (isOpen) {
            await keepOpenGame(); // to be brought back as it was
            await closeGame();
            wasOpen = draft.id;
            look();
        }
        if (family) unfolded.add(family); // its copies do not go with it
        await letGo(isOpen ? drafts.list.find(({ id }) => id === draft.id) ?? draft : draft, holdBack(draft.id));
    }
    async function restore(id: string) {
        await bringBack(id);
        void sendAll();
        if (id === wasOpen && isEmpty) await open(() => openGame(id), true);
    }
    let versions = $state.raw<Version[]>([]);
    $effect(() => {
        void drafts.isBusy;
        const id = listOf;
        if (id) void versionsOf(id).then((list) => { versions = list; }, () => {});
        else versions = [];
    });
    // Those of the browser, and what only the account has: from another device, or cleared here. The newest is the game as it is.
    const earlier = $derived.by(() => {
        if (isEmpty) return [];
        const id = listOf, older = account.list.find((draft) => draft.id === id)?.older ?? [];
        return [...versions.slice(isPassing ? 0 : 1).map((version) => ({ time: version.time, what: version.what, isVisit: version.isVisit, isMine: version.isMine, open: async () => { newVisit(); await openVersion(id, version); if (!compatSource.value) { account.isBehind = false; asOf(version.time, id); } return true; } })),
            ...older.filter(({ time }) => !versions.some((version) => Math.abs(version.time - time) < 90000)).map(({ rev, time, what, mine }) => ({ time, what: what ?? '', isVisit: false, isMine: mine, open: async () => { await openFromAccount(id, rev, true); asOf(time, id); return true; } }))].sort((a, b) => b.time - a.time);
    });
    /** The copy says what it is, or two games of one name would stand in the list. */
    function asOf(time: number, from: string) {
        noteGame(t('as of {}', new Date(time).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })));
        lookOnly(from);
    }
    function when(time: number) {
        const date = new Date(time), clock = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        return date.toDateString() === new Date(now).toDateString() ? clock : `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${clock}`;
    }

    let now = $state(Date.now());
    onMount(() => {
        look();
        const timer = setInterval(() => now = Date.now(), 20000);
        return () => clearInterval(timer);
    });
    // Once a visit, after the panel is there: a large game takes a moment.
    const look = () => void setTimeout(() => untrack(() => {
        if (isEmpty) return void ([sizes, problems] = [undefined, []]);
        published = publishedAs(gameId());
        problems = checkGame().sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
        sizes = { all: JSON.stringify(app).length, pictures: pictureBytes(app) };
    }), 250);
    const ORDER = ['never', 'gone', 'lost', 'empty', 'away'];

    const mega = (n: number) => n < 1e5 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`;

    /** The open game is kept first. */
    async function open(load: () => Promise<boolean>, isStaying = false) {
        error = '';
        const go = async () => {
            try {
                if (await load()) {
                    if (!isStaying) return close();
                    isAside = false;
                    onopen();
                    scrollTo(0, 0);
                }
            } catch (e) { error = (e as Error).message; }
            look();
        };
        isOpening = true;
        try {
            if (await keepOpenGame()) return await go();
            error = t('The game that is open could not be kept: save its file first.');
            anyway = go;
        } finally { isOpening = false; }
    }
    const onCafe = async () => { published = await publishOnCafe(isLight && !compatSource.value) ?? published; };
    async function publish() {
        step = t('Packing…');
        part = 0;
        try {
            await exportWithViewer({ isLight: isLight && !compatSource.value, onprogress: (done, all) => { step = t('Pictures: {} of {}', done, all); part = done / all; } });
        } finally { step = ''; }
    }
</script>

<style>
    .all { padding:0 20px 34px; font:14px/1.45 system-ui; }
    h4 { margin:24px 0 8px; font:600 15px system-ui; }
    p { margin:8px 0 12px; font-size:13px; opacity:.8; }
    small { display:block; font-size:12.5px; font-weight:400; opacity:.75; }
    button, label.main { border:0; color:inherit; font:inherit; cursor:pointer; }
    .main { display:block; width:100%; height:44px; border-radius:9px; background:var(--action); color:#fff !important; font:500 15px/44px system-ui !important; text-align:center; }
    .main:hover { filter:brightness(1.12); }
    .main:disabled { opacity:.75; }
    .main input { display:none; }
    .second, .wide { background:#85889430; color:inherit !important; }
    .second:hover, .wide:hover, .small:hover { background:#85889450; }
    .wide { display:block; width:100%; min-height:38px; padding:4px 10px; box-sizing:border-box; margin-top:8px; border-radius:9px; }
    .now, li { display:flex; align-items:center; gap:10px; }
    .now span, li span { flex:1; min-width:0; }
    ul { margin:6px 0 0; padding:0; list-style:none; }
    li { padding:8px 0; border-top:1px solid #8883; }
    li b { display:block; overflow:hidden; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
    .games { margin:6px -8px 0; }
    .games li { gap:2px; padding:2px 0; border:0; border-radius:9px; }
    .games li:hover { background:#85889426; }
    .games .here { background:#85889440; }
    .game { flex:1; min-width:0; display:flex; align-items:center; gap:11px; padding:6px 8px; border-radius:9px; background:transparent; text-align:left; }
    .game:disabled { opacity:1; }
    .game[aria-current=true] { cursor:default; }
    em { display:block; overflow:hidden; font-style:normal; font-size:13px; text-overflow:ellipsis; white-space:nowrap; }
    .aside { display:flex; align-items:center; gap:6px; margin-top:8px; }
    .aside input, .search { flex:1; min-width:0; box-sizing:border-box; height:36px; padding:0 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    .search { width:100%; }
    .go { background:var(--action); color:#fff !important; }
    .small { height:32px; padding:0 13px; border-radius:7px; background:#85889430; }
    .x { display:grid; place-items:center; min-width:30px; height:32px; padding:0 6px; border-radius:7px; background:transparent; font-size:13px; opacity:.7; }
    .x:hover, .x:focus-visible { background:#85889438; opacity:1; }
    .many { display:flex; align-items:center; gap:3px; font-size:12.5px; white-space:nowrap; }
    .games .copy { margin-left:22px; }
    .games .left { position:relative; min-height:48px; padding:0 8px; overflow:hidden; background:#85889420; }
    .left span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; opacity:.8; }
    .time { position:absolute; left:0; bottom:0; width:100%; height:2px; background:var(--action); transform-origin:0 0; animation:go linear forwards; }
    @keyframes go { to { transform:scaleX(0); } }
    .cover { display:flex; align-items:center; gap:12px; width:100%; margin:4px 0 12px; padding:8px 12px 8px 8px; border-radius:9px; background:#85889430; text-align:left; }
    .cover:hover { background:#85889450; }
    .cover b { font-weight:600; }
    .cover > span { flex:1; min-width:0; }
    .cover .card { flex:none; width:39px; height:52px; overflow:hidden; border-radius:5px; background:#85889440; }
    .card img { display:block; width:100%; height:100%; object-fit:cover; }
    .sure { background:#a3263a !important; color:#fff; opacity:1; }
    @media (max-width:650px) { .aside input, .search { height:42px; font-size:16px; } }
    a { color:inherit; }
    svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; }
    .error { padding:8px 11px; border-radius:8px; background:#a3263a28; opacity:1; }
    .link { padding:0; background:transparent; text-decoration:underline; }
    summary { cursor:pointer; padding:6px 0; font-weight:600; }
    .problems { margin-bottom:12px; padding:4px 12px 8px; border-radius:9px; background:#85889426; }
    .problems > button:not(.link) { display:block; width:100%; padding:6px 8px; border-radius:7px; background:transparent; text-align:left; }
    .problems > button:not(.link):hover { background:#85889440; }
    .problems b { font-weight:600; }
    .check { display:flex; align-items:flex-start; gap:10px; margin:0 0 12px; cursor:pointer; }
    .check input { width:17px; height:17px; margin-top:2px; accent-color:var(--action); }
    .bar { height:4px; margin-top:7px; border-radius:2px; overflow:hidden; background:#8884; }
    .bar div { height:100%; background:var(--ink); transition:width .2s; }
    .cloud { width:14px; height:14px; margin:0 2px -2px 0; }
    .two { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }
    .more { margin-top:22px; }
    .versions { margin-top:12px; }
    .versions ul { max-height:330px; overflow:auto; }
    .versions small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .versions .mine { padding-left:10px; box-shadow:inset 3px 0 var(--action); }
</style>
