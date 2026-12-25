<!-- A drawing for a scene by the author's own AI: copy the task into its chat, paste the answer. Or any SVG code. -->
<div class="draw">
    {#if old === undefined}
        <div class="line" role="group" aria-label="What it is">
            <button aria-pressed={!isCover} onclick={() => isCover = false}>A figure</button>
            <button aria-pressed={isCover} onclick={() => isCover = true}>A background</button>
        </div>
    {/if}
    <label>{old === undefined ? 'What should be drawn?' : 'What should change?'}
        <textarea rows="2" bind:value={wish} placeholder={old === undefined ? 'A candle whose flame trembles' : 'The hair moves in the wind'}></textarea></label>
    <button class="wide" onclick={copy}>{#if copied}<Icon name="check" /> Copied{:else}Copy the task for an AI{/if}</button>
    <label>Paste its answer here
        <textarea rows="4" spellcheck="false" value={old ?? ''} oninput={take} placeholder={'<svg …>'}></textarea></label>
    {#if isBroken}<p class="error" role="alert">There is no whole SVG in it. It begins with {'<svg'} and ends with {'</svg>'}.</p>{/if}
    <p>ChatGPT, Claude or any other. Its motion is part of the drawing.</p>
</div>

<script lang="ts">
    import Icon from './Icon.svelte';
    import { drawTask, readDrawing } from '$lib/store/editor/scene-draw';

    let { old, height, ontake }: { /** The code of the drawing that is changed. */ old?: string; height?: number; ontake: (image: string, isCover: boolean, name: string) => void } = $props();
    let wish = $state(''), isCover = $state(false), copied = $state(false), isBroken = $state(false);
    async function copy() {
        await navigator.clipboard.writeText(drawTask(wish, { isCover, height, old }));
        copied = true;
        setTimeout(() => copied = false, 2000);
    }
    function take(e: Event) {
        const text = (e.currentTarget as HTMLTextAreaElement).value, image = readDrawing(text);
        isBroken = !!text.trim() && !image;
        if (image && text !== old) ontake(image, isCover, wish.trim().slice(0, 30));
    }
</script>

<style>
    * { box-sizing:border-box; }
    .draw { margin:8px 0; padding:10px; border-radius:10px; background:#8585852e; }
    .line { display:flex; gap:6px; margin-bottom:8px; }
    .line button { flex:1; }
    button { min-height:36px; border:0; border-radius:8px; background:var(--input); color:inherit; font:inherit; }
    [aria-pressed=true] { background:var(--action); color:#fff; }
    .wide { width:100%; margin-bottom:8px; }
    label { display:block; font-size:13px; }
    textarea { display:block; width:100%; margin:4px 0 8px; padding:7px 9px; border:0; border-radius:8px; background:var(--input); color:inherit; font:13px/1.4 system-ui; resize:vertical; }
    p { margin:4px 0 0; font-size:12.5px; opacity:.75; }
    .error { opacity:1; color:#b3261e; }
    :global(.studio-dark) .error { color:#ff8f9b; }
    @media (max-width:650px) { button { min-height:42px; } textarea { font-size:16px; } }
</style>
