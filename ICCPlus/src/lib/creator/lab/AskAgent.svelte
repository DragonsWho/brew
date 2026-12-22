<!-- A look by the user's own AI: copy the task into its chat, paste the answer. -->
<ol>
    <li>
        <label>What should it look like?
            <textarea rows="2" bind:value={wish} placeholder="A rainy detective story, old paper, one red accent"></textarea></label>
        <button class="go" onclick={copyTask}>{isCopied ? '✓ Copied' : 'Copy the task'}</button>
    </li>
    <li>Paste it into the chat with your AI – ChatGPT, Claude, any other.</li>
    <li>
        <label>Paste its answer here
            <textarea rows="4" bind:value={answer} oninput={take} spellcheck="false" placeholder={'{"palette": …}'}></textarea></label>
        {#if error}<p class="error" role="alert">{error}</p>{:else if done}<p role="status">{done}</p>{/if}
    </li>
</ol>
<details>
    <summary>The task, in full</summary>
    <pre>{lookTask(wish)}</pre>
</details>

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import { lookTask, readLook } from '$lib/store/editor/agent';
    import { paintOver, type Values } from '$lib/store/editor/paint.svelte';
    import { paletteStyle, problems, readPalette } from '$lib/store/editor/palette';
    import { textFonts } from '$lib/store/editor/state.svelte';
    import { useFonts } from '$lib/store/editor/fonts';

    let wish = $state(''), answer = $state(''), error = $state(''), done = $state('');
    let isCopied = $state(false);

    async function copyTask() {
        try {
            await navigator.clipboard.writeText(lookTask(wish));
            isCopied = true;
            setTimeout(() => isCopied = false, 2000);
        } catch { error = 'The browser does not allow copying: take the text from below.'; }
    }
    function take() {
        error = done = '';
        if (!answer.trim()) return;
        try {
            const { palette, fonts, corners } = readLook(answer);
            const known = [...textFonts], next = { ...readPalette(app.styling), ...palette };
            const values: Values = Object.keys(palette).length ? paletteStyle(next, app.styling) : {};
            useFonts([fonts.title, fonts.text].filter((name) => name && !known.includes(name)) as string[]);
            if (fonts.title) Object.assign(values, { rowTitle: fonts.title, objectTitle: fonts.title, addonTitle: fonts.title });
            if (fonts.text) Object.assign(values, { rowText: fonts.text, objectText: fonts.text, addonText: fonts.text, scoreText: fonts.text, barTextFont: fonts.text });
            if (corners !== undefined) Object.assign(values, { objectBorderRadiusIsPixels: true }, Object.fromEntries(['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => [`objectBorderRadius${corner}`, corners])));
            paintOver('all', {}, values);
            if (Object.keys(palette).length) delete app.editorPalette; // these colors were not made on the wheel
            const left = Object.keys(palette).length ? problems(next).length : 0;
            done = left ? `Done, but ${left === 1 ? 'one thing is' : left + ' things are'} hard on the eyes: see Palette.` : 'Done. Undo takes it back.';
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
    .go { margin-top:7px; padding:7px 14px; border:0; border-radius:7px; background:var(--action); color:#fff; font:inherit; }
    p { margin:7px 0 0; font-size:13px; }
    .error { color:#a11327; }
    :global(.studio-dark) .error { color:#ff8f9b; }
    summary { cursor:pointer; font-size:13px; }
    pre { white-space:pre-wrap; margin-top:6px; padding:10px; border-radius:8px; background:var(--input); font:12px/1.45 ui-monospace, monospace; }
</style>
