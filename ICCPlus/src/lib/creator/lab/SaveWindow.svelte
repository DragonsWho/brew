<!-- Keep the game, open another one, give it to players (lab flag save-window). -->
<SideDrawer title={isEmpty ? 'Open' : 'Save and open'} width={420} onclose={onclose}>
    <div class="all">
        {#if !isEmpty}
            <button class="main" onclick={saveToDisk}>Save the project file</button>
            <p>All of your game in one file, pictures as you gave them{sizes ? ` – ${mega(sizes.all)}` : ''}. Keep it where you keep what matters.</p>
        {/if}
        <label class="main" class:second={!isEmpty}>Open a file…<input type="file" accept=".json, .zip" onchange={async (e) => { const { files } = e.currentTarget; if (files?.length) await open(() => loadFromDisk(files)); (e.target as HTMLInputElement).value = ''; }} /></label>
        {#if error}<p class="error" role="alert">{error}{#if anyway} <button class="link" onclick={() => { const go = anyway!; anyway = undefined; error = ''; void go(); }}>Open the other game anyway</button>{/if}</p>{/if}

        <h4>Drafts</h4>
        {#if !isEmpty}
            <div class="now">
                <span>{drafts.isBusy ? 'Keeping…' : isKept ? `Kept ${ago(drafts.saved)}` : gameId() === DEMO ? 'The demo is not kept by itself' : 'Not kept yet'}</span>
                <button class="small" disabled={drafts.isBusy} onclick={() => { error = ''; void keepDraft(true); }}>Keep now</button>
            </div>
            {#if drafts.failed}<p class="error" role="alert">There is no room for this game in the browser. Save the project file.</p>{/if}
        {/if}
        {#if hasAccounts}
            {#if account.isOn}
                <div class="now"><span>{account.step || (compatSource.value ? 'This game keeps its own engine and stays in this browser' : account.time ? `In your account ${ago(account.time)}` : `Connected to ${account.name}`)}</span><button class="link" onclick={disconnect}>Disconnect</button></div>
            {:else}
                <button class="wide" onclick={connect}>Keep them in your cyoa.cafe account</button>
                <p>Then they are on all your devices. Pictures go there lighter.</p>
            {/if}
            {#if account.error}<p class="error" role="alert">{account.error}</p>{/if}
            {#if account.isBehind && !isEmpty}
                <div class="error" role="alert">
                    Your account has a newer state of this game, from another device.
                    <div class="two"><button class="small" onclick={() => open(() => openFromAccount(gameId()))}>Open the newer one</button><button class="small" onclick={keepAsCopy}>Keep mine as a copy</button></div>
                </div>
            {/if}
        {/if}
        <ul>
            {#each shown as draft (draft.id)}
                {@const there = account.list.find(({ id }) => id === draft.id)}
                {@const isHere = draft.id === gameId() && !isEmpty}
                <li class:here={isHere}>
                    <i class="look" style:background={draft.colors[0]} style:color={draft.colors[2]}><i style:background={draft.colors[1]}>Aa</i></i>
                    <span><b>{draft.name}</b><small>{#if there}<svg class="cloud" viewBox="0 0 24 24" role="img" aria-label="in your account"><path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 9.2 4.5 4.5 0 0 0 7 18z"/></svg> {/if}{isHere ? 'open now' : ago(draft.time)} · {draft.cards} {draft.cards === 1 ? 'card' : 'cards'} · {mega(draft.bytes)}</small></span>
                    {#if !isHere}
                        <button class="small" onclick={() => open(() => there && isNewer(there) ? openFromAccount(draft.id) : openDraft(draft.id))}>Open</button>
                        <button class="x" class:sure={sure === draft.id} aria-label="Delete {draft.name}" title="Delete" onblur={() => sure = ''} onclick={() => { if (sure !== draft.id) sure = draft.id; else { sure = ''; void removeDraft(draft.id); if (there) void removeFromAccount(draft.id); } }}>{#if sure === draft.id}{there ? 'Delete everywhere?' : 'Delete?'}{:else}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>{/if}</button>
                    {/if}
                </li>
            {/each}
        </ul>
        {#if earlier.length}
            <details class="versions">
                <summary>Versions of this game</summary>
                <ul>
                    {#each earlier as { time, what, isVisit, isMine, open: go } (time)}
                        <li class:mine={isMine}><span><b>{when(time)}</b><small>{[isMine && 'Saved by you', isVisit && 'Before this visit', what].filter(Boolean).join(' · ')}</small></span><button class="small" title={compatSource.value ? undefined : 'Opens as a copy'} onclick={() => open(go)}>Open</button></li>
                    {/each}
                </ul>
            </details>
        {/if}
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
            {#if hasAccounts}
                <button class="main" disabled={!!step || !!publishing.step} onclick={onCafe}>{publishing.step || (published ? 'Publish the changes' : 'Publish on cyoa.cafe')}</button>
                {#if publishing.step}<div class="bar"><div style:width="{publishing.part * 100}%"></div></div>{/if}
                {#if publishing.error}<p class="error" role="alert">{publishing.error}</p>{/if}
                {#if published}<p>Published {ago(published.time)}: <a href={published.url} target="_blank" rel="noopener">{published.url.replace(/^https?:\/\/|\/$/g, '')}</a></p>{/if}
            {/if}
            <button class={hasAccounts ? 'wide' : 'main'} disabled={!!step || !!publishing.step} onclick={publish}>{step || 'Make the web page (.zip)'}</button>
            {#if step}<div class="bar"><div style:width="{part * 100}%"></div></div>{/if}
            <p>{hasAccounts ? 'The .zip is for any other host.' : 'Upload it to cyoa.cafe or any other host.'} <button class="link" onclick={() => dialog = 'page'}>Title and loading screen</button></p>
        {/if}

        <details class="more">
            <summary>More</summary>
            {#if compatSource.value || lab('open-from-cafe')}<OpenFromCafe />{/if}
            {#if !isEmpty}<button class="wide" onclick={() => exportZip()}>Save the project with pictures as files (.zip)</button>{/if}
            <button class="wide" onclick={() => dialog = 'slots'}>Numbered save slots</button>
        </details>
    </div>
</SideDrawer>
{#if dialog === 'page'}<AppViewerConfig open={true} onclose={() => dialog = ''} />
{:else if dialog === 'slots'}<AppSaveLoad open={true} onclose={() => dialog = ''} />{/if}

<script lang="ts">
    import { onMount, untrack } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import { compatSource } from '$lib/compat/session.svelte';
    import { checkGame, type Problem } from '$lib/store/editor/check-game';
    import { exportWithViewer, exportZip, saveToDisk } from '$lib/store/editor/download';
    import { DEMO, drafts, gameId, keepDraft, keepOpenGame, newVisit, openDraft, removeDraft } from '$lib/store/editor/drafts.svelte';
    import { openVersion, versionsOf, type Version } from '$lib/store/editor/versions';
    import { account, connect, disconnect, hasAccounts, isNewer, keepAsCopy, openFromAccount, removeFromAccount } from '$lib/store/editor/account.svelte';
    import { loadFromDisk } from '$lib/store/editor/import-export';
    import { publishedAs, publishing, publishOnCafe } from '$lib/store/editor/publish.svelte';
    import { pictureBytes } from '$lib/store/editor/lighten';
    import AppSaveLoad from '../AppSaveLoad.svelte';
    import AppViewerConfig from '../AppViewerConfig.svelte';
    import { lab } from './flags.svelte';
    import OpenFromCafe from './OpenFromCafe.svelte';
    import { showCard } from './rule.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { onclose }: { onclose: () => void } = $props();
    let dialog = $state<'' | 'page' | 'slots'>('');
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
    const shown = $derived([...drafts.list, ...account.list.filter(({ id }) => !drafts.list.some((draft) => draft.id === id))].sort((a, b) => b.time - a.time));
    let versions = $state.raw<Version[]>([]);
    $effect(() => {
        void drafts.isBusy;
        const id = isEmpty ? '' : gameId();
        if (id) void versionsOf(id).then((list) => { versions = list; }, () => {});
        else versions = [];
    });
    // Those of the browser, and what only the account has: from another device, or cleared here. The newest is the game as it is.
    const earlier = $derived.by(() => {
        if (isEmpty) return [];
        const id = gameId(), older = account.list.find((draft) => draft.id === id)?.older ?? [];
        return [...versions.slice(1).map((version) => ({ time: version.time, what: version.what, isVisit: version.isVisit, isMine: version.isMine, open: async () => { newVisit(); await openVersion(id, version); if (!compatSource.value) account.isBehind = false; return true; } })),
            ...older.filter(({ time }) => !versions.some((version) => Math.abs(version.time - time) < 90000)).map(({ rev, time, what, mine }) => ({ time, what: what ?? '', isVisit: false, isMine: mine, open: () => openFromAccount(id, rev, true) }))].sort((a, b) => b.time - a.time);
    });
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
    function ago(time: number) {
        const minutes = Math.floor((Math.max(now, time) - time) / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes} min ago`;
        if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h ago`;
        return new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    }

    /** The open game is kept first. */
    async function open(load: () => Promise<boolean>) {
        error = '';
        const go = async () => {
            try { if (await load()) return onclose(); } catch (e) { error = (e as Error).message; }
            look();
        };
        if (await keepOpenGame()) return go();
        error = 'The game that is open could not be kept: save its file first.';
        anyway = go;
    }
    const onCafe = async () => { published = await publishOnCafe(isLight && !compatSource.value) ?? published; };
    async function publish() {
        step = 'Packing…';
        part = 0;
        try {
            await exportWithViewer({ isLight: isLight && !compatSource.value, onprogress: (done, all) => { step = `Pictures: ${done} of ${all}`; part = done / all; } });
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
    .wide { display:block; width:100%; height:38px; margin-top:8px; border-radius:9px; }
    .now, li { display:flex; align-items:center; gap:10px; }
    .now span, li span { flex:1; min-width:0; }
    ul { margin:6px 0 0; padding:0; list-style:none; }
    li { padding:8px 0; border-top:1px solid #8883; }
    li b { display:block; overflow:hidden; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
    .look { display:grid; place-items:center; width:46px; height:36px; border-radius:7px; box-shadow:inset 0 0 0 1px #8886; font:600 12px system-ui; }
    .look i { display:grid; place-items:center; width:30px; height:22px; border-radius:4px; font-style:normal; }
    .small { height:32px; padding:0 13px; border-radius:7px; background:#85889430; }
    .x { display:grid; place-items:center; min-width:30px; height:32px; padding:0 6px; border-radius:7px; background:transparent; font-size:13px; opacity:.7; }
    .x:hover, .x:focus-visible { background:#85889438; opacity:1; }
    .sure { background:#a3263a !important; color:#fff; opacity:1; }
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
    .versions ul { max-height:330px; overflow:auto; }
    .versions small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .versions .mine { padding-left:10px; box-shadow:inset 3px 0 var(--action); }
</style>
