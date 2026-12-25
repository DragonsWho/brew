<!-- The fonts of the game: one for titles, one for texts, each shown in its own letters. They are kept in the project (fonts.ts). -->
{#each [['title', 'Titles'], ['text', 'Texts']] as [what, label] (what)}
    <button class="now" aria-expanded={open === what} aria-label="Font of the {label.toLowerCase()}" onclick={() => open = open === what ? '' : what}>
        <small>{t(label)}</small><span style:font-family="'{of(what)}'">{of(what)}</span>
    </button>
    {#if open === what}
        <div class="list">
            <div class="kinds" role="group" aria-label="Kind of font">
                {#each kinds as name (name)}<button aria-pressed={kind === name} onclick={() => kind = name}>{t(name)}</button>{/each}
            </div>
            <div class="fonts">
                {#each shown as { name, cyr } (name)}
                    <button aria-pressed={of(what) === name} aria-label={t(name)} onclick={() => choose(what, name)}><span style:font-family="'sample {name}', system-ui">{name}</span>{#if cyr}<i title="Has Cyrillic letters">Аа</i>{/if}</button>
                {/each}
            </div>
            <form onsubmit={(e) => { e.preventDefault(); void other(what); }}>
                <input placeholder="Another font: its name or a link…" aria-label="Another font" bind:value={wish} onpaste={() => setTimeout(() => { if (wish.includes('fonts.g')) void other(what); })} />
                <button type="button" class="ask" aria-expanded={isAsking} aria-label="Where do I find more fonts?" onclick={() => isAsking = !isAsking}>?</button>
            </form>
            {#if isAsking}
                <ol>
                    <li>Open <a href="https://fonts.google.com/" target="_blank" rel="noreferrer">Google Fonts <Icon name="out" size={15} /></a>: free fonts, also for games you sell.</li>
                    <li>Find one you like. To see your own language, choose it there under Language.</li>
                    <li>Click it, copy the address of that page and paste it here. Its name works too: <i>Playfair Display</i>.</li>
                </ol>
                <p>The font becomes a part of your game. Nobody has to install anything.</p>
            {/if}
            {#if note}<p role="status">{note}</p>{/if}
        </div>
    {/if}
{/each}

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { FONTS, fontNameIn, useFonts } from '$lib/store/editor/fonts';
    import { paintOver } from '$lib/store/editor/paint.svelte';
    import { onMount } from 'svelte';

    const FIELDS: Record<string, string[]> = { title: ['rowTitle', 'objectTitle', 'addonTitle'], text: ['rowText', 'objectText', 'addonText', 'scoreText', 'barTextFont', 'multiChoiceTextFont'] };
    // Of a game in Cyrillic letters only the fonts that have them.
    const isCyrillic = app.rows.some((row) => /[а-яё]/i.test(row.title + row.titleText + row.objects.map((x) => x.title + x.text).join('')));
    const good = FONTS.filter((font) => !isCyrillic || font.cyr);
    const kinds = ['All', ...new Set(good.map((font) => font.kind))];
    let open = $state('');
    let kind = $state('All');
    let wish = $state(''), note = $state('');
    let isAsking = $state(false);
    const of = (what: string) => app.styling[FIELDS[what][1]] as string;
    const shown = $derived(good.filter((font) => kind === 'All' || font.kind === kind));

    function choose(what: string, name: string) {
        useFonts([name]);
        paintOver('all', {}, Object.fromEntries(FIELDS[what].flatMap((field) => [[field, name], [`custom${field[0].toUpperCase()}${field.slice(1)}`, false]])));
        note = '';
    }
    async function other(what: string) {
        const typed = fontNameIn(wish);
        if (!/^\w[\w -]*$/.test(typed)) return void (note = typed ? t('That is not the name of a font.') : '');
        note = t('Looking…');
        for (const name of new Set([typed, typed.replace(/\b[a-z]/g, (x) => x.toUpperCase())])) {
            const answer = await fetch(`https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}&display=swap`).catch(() => undefined);
            if (!answer?.ok) continue;
            choose(what, name);
            wish = '';
            isAsking = false;
            return;
        }
        note = t('Google Fonts has no “{}”.', typed);
    }
    // The names alone, a few letters each, under names of their own: the whole fonts would be megabytes.
    onMount(() => {
        const id = 'font-samples';
        if (document.getElementById(id)) return;
        void Promise.all(FONTS.map(({ name }) => fetch(`https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}&text=${encodeURIComponent([...new Set(name)].join(''))}`).then((x) => x.ok ? x.text() : '').catch(() => '')))
            .then((sheets) => { if (!document.getElementById(id)) document.head.append(Object.assign(document.createElement('style'), { id, textContent: sheets.join('\n').replace(/font-family:\s*'/g, "font-family: 'sample ") })); });
    });
</script>

<style>
    button { color:inherit; background:transparent; border:0; border-radius:7px; font:inherit; text-align:left; }
    button:hover { background:#85889438; }
    .now { display:flex; align-items:baseline; gap:10px; width:100%; padding:7px 10px; margin-top:6px; background:var(--input); font-size:18px; white-space:nowrap; overflow:hidden; }
    small { flex:none; min-width:48px; margin-right:8px; font:13px system-ui; }
    .list { margin:6px 0 10px; }
    .kinds { display:flex; flex-wrap:wrap; gap:3px; }
    .kinds button { padding:3px 8px; font-size:13px; }
    .kinds [aria-pressed=true] { background:var(--action); color:#fff; }
    .fonts { max-height:230px; margin:6px 0; overflow:auto; border-radius:8px; background:#8588941f; }
    .fonts button { display:flex; align-items:center; width:100%; padding:5px 10px; font-size:19px; line-height:1.35; }
    .fonts span { flex:1; }
    .fonts [aria-pressed=true] { background:var(--action); color:#fff; }
    i { font:11px system-ui; opacity:.6; }
    input { width:100%; height:32px; padding:0 10px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; }
    p { margin:6px 0 0; font-size:13px; }
    form { display:flex; gap:6px; }
    .ask { flex:none; width:32px; height:32px; border-radius:50%; background:var(--input); font-weight:600; text-align:center; }
    ol { margin:9px 0 0; padding-left:20px; font-size:13px; line-height:1.45; }
    li + li { margin-top:4px; }
    li i { font:inherit; font-weight:600; opacity:1; }
    a { color:inherit; font-weight:600; }
</style>
