<!-- The look by the user's own AI: copy the task into its chat, paste the answer, show it what came out, ask again. -->
<ol>
    <li>
        <label>What should it look like?
            <textarea rows="2" bind:value={wish} placeholder="A rainy detective story, old paper, one red accent"></textarea></label>
        <button class="go" onclick={() => copy('task', lookTask(wish))}>{#if copied === 'task'}<Icon name="check" /> Copied{:else}Copy the task{/if}</button>
    </li>
    <li>Paste it into the chat with your AI – ChatGPT, Claude, any other.</li>
    <li>
        <label>Paste its answer here
            <textarea rows="4" bind:value={answer} oninput={take} spellcheck="false" placeholder={'{"palette": …, "skin": …}'}></textarea></label>
        {#if error}
            <p class="error" role="alert">{error}</p>
            <button onclick={() => copy('error', `The editor could not take your answer: ${error}\nSend the whole JSON again, corrected.`)}>{#if copied === 'error'}<Icon name="check" /> Copied{:else}Copy this for the AI{/if}</button>
        {:else if done}<p role="status">{done}</p>{/if}
    </li>
    <li>
        Show it what came out: it sees only this picture.
        <button class="sheet" disabled={isDrawing} aria-label="Draw the picture" title="Draw it anew" onclick={draw}>{#if sheet}<img src={sheet} alt="The look on cards in every state" />{:else}{isDrawing ? 'Drawing…' : 'Draw the picture'}{/if}</button>
        {#if sheet}
            <div class="two"><button onclick={copyPicture}>{#if copied === 'picture'}<Icon name="check" /> Copied{:else}Copy the picture{/if}</button><a href={sheet} download="look.png">Save it</a></div>
            {#if broken.length}<p class="error">The lines of the frame do not meet at some corners. The message below tells the AI where.</p>{/if}
            <label>What should it change?
                <textarea rows="2" bind:value={change} placeholder="Nothing written: it finds out itself"></textarea></label>
            <button class="go" onclick={() => copy('again', againTask(change, broken))}>{#if copied === 'again'}<Icon name="check" /> Copied{:else}Copy the message{/if}</button>
            <p>Send both, then paste the new answer above.</p>
        {/if}
    </li>
</ol>
<p>Then turn the knobs yourself: Palette, Frames and effects. Undo takes any answer back.</p>
<details>
    <summary>The task, in full</summary>
    <pre>{lookTask(wish)}</pre>
</details>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { againTask, lookTask, readLook, skinProblems } from '$lib/store/editor/agent';
    import { paintOver, wearSkin, type Values } from '$lib/store/editor/paint.svelte';
    import { paletteStyle, problems, readPalette } from '$lib/store/editor/palette';
    import { textFonts } from '$lib/store/editor/state.svelte';
    import { useFonts } from '$lib/store/editor/fonts';
    import type { Skin } from '$lib/store/editor/skin';
    import { onDestroy } from 'svelte';
    import { drawSheet } from './LookSheet.svelte';

    let wish = $state(''), answer = $state(''), change = $state(''), error = $state(''), done = $state('');
    let copied = $state(''), sheet = $state(''), isDrawing = $state(false);
    let broken = $state.raw<string[]>([]);
    let picture: Blob | undefined;
    onDestroy(() => URL.revokeObjectURL(sheet));

    function said(what: string) {
        copied = what;
        setTimeout(() => copied = '', 2000);
    }
    async function copy(what: string, text: string) {
        try {
            await navigator.clipboard.writeText(text);
            said(what);
        } catch { error = t('The browser does not allow copying: take the text from below.'); }
    }
    async function draw() {
        isDrawing = true;
        try {
            broken = await skinProblems(app.editorSkin as Skin | undefined);
            picture = await drawSheet();
            URL.revokeObjectURL(sheet);
            sheet = URL.createObjectURL(picture);
        } catch (e) {
            error = t('The picture was not drawn: {}. A screenshot of the page does as well.', (e as Error).message || t('the browser refused'));
        } finally { isDrawing = false; }
    }
    async function copyPicture() {
        try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture! })]);
            said('picture');
        } catch { error = t('The browser does not allow copying pictures: save it and drop the file into the chat.'); }
    }
    function take() {
        error = done = '';
        if (!answer.trim()) return;
        try {
            const { palette, fonts, corners, skin, without = [] } = readLook(answer);
            const known = [...textFonts], next = { ...readPalette(app.styling), ...(palette.title ? { rowTitle: undefined } : {}), ...palette };
            const values: Values = Object.keys(palette).length ? paletteStyle(next, app.styling) : {};
            useFonts([fonts.title, fonts.text].filter((name) => name && !known.includes(name)) as string[]);
            if (fonts.title) Object.assign(values, { rowTitle: fonts.title, objectTitle: fonts.title, addonTitle: fonts.title });
            if (fonts.text) Object.assign(values, { rowText: fonts.text, objectText: fonts.text, addonText: fonts.text, scoreText: fonts.text, barTextFont: fonts.text });
            if (corners !== undefined) Object.assign(values, { objectBorderRadiusIsPixels: true }, Object.fromEntries(['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => [`objectBorderRadius${corner}`, corners])));
            if (Object.keys(values).length) paintOver('all', {}, values);
            if (Object.keys(palette).length) delete app.editorPalette; // these colors were not made on the wheel
            if (skin) {
                const all: Record<string, unknown> = { name: 'By your AI', ...$state.snapshot(app.editorSkin), ...skin };
                for (const part of without) delete all[part];
                wearSkin(all as Skin);
            }
            const left = Object.keys(palette).length ? problems(next).length : 0;
            done = left ? t('Done, but {} hard on the eyes: see Palette.', left === 1 ? t('one thing is') : left + ' things are') : t('Done. Undo takes it back.');
            if (skin || sheet) setTimeout(draw, 400); // after the page wears it
        } catch (e) {
            error = (e as Error).message;
        }
    }
</script>

<style>
    ol { margin:0; padding-left:20px; }
    li { margin-bottom:14px; }
    label { display:block; }
    textarea { display:block; width:100%; margin-top:5px; padding:8px 10px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; resize:vertical; }
    button, a { margin-top:7px; padding:7px 14px; border:0; border-radius:7px; background:var(--input); color:inherit; font:inherit; text-decoration:none; text-align:center; }
    .go { background:var(--action); color:#fff; }
    .sheet { display:block; width:100%; min-height:44px; padding:0; overflow:hidden; }
    .sheet img { display:block; width:100%; }
    .two { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px; }
    p { margin:7px 0 0; font-size:13px; }
    .error { color:#a11327; }
    :global(.studio-dark) .error { color:#ff8f9b; }
    summary { margin-top:12px; cursor:pointer; font-size:13px; }
    pre { white-space:pre-wrap; margin-top:6px; padding:10px; border-radius:8px; background:var(--input); font:12px/1.45 ui-monospace, monospace; }
</style>
