<!-- The picture of a row or a card in its window: a file goes straight into the frame on the page (PictureTools.svelte), a link stays a link. -->
<div class="line picture-line">
    {#if item.image}
        <button class="picture" title="Fit it in its frame" onclick={() => send()}><img src={item.image} alt="" />Fit</button>
        <button onclick={() => file.click()}>Another…</button>
        <button aria-pressed={isLink} onclick={() => isLink = !isLink}>Link…</button>
        <button class="off" title="Remove the picture" aria-label="Remove the picture" onclick={remove}>×</button>
    {:else}
        <button style:flex="2.4" onclick={() => file.click()}>Add a picture</button>
        <button aria-pressed={isLink} onclick={() => isLink = !isLink}>Link…</button>
    {/if}
</div>
<input type="file" accept="image/*" hidden bind:this={file} onchange={() => { if (file.files?.[0]) send(file.files[0]); }} />
{#if isLink}
    <form onsubmit={(e) => { e.preventDefault(); if (link.trim()) send(link.trim()); }}><input {@attach (el) => el.focus()} aria-label="Link to the picture" placeholder="https://…" bind:value={link} /><button>Use</button></form>
{/if}

<script lang="ts">
    import type { Choice, Row } from '$core/store/types';
    import { pictureAsk } from './price.svelte';

    let { item, row, onclose }: { item: Row | Choice; row: Row; onclose: () => void } = $props();
    let file: HTMLInputElement;
    // svelte-ignore state_referenced_locally
    let isLink = $state(false), link = $state((item as { imageLink?: string }).imageLink ?? '');
    /** Nothing: the picture that is there. */
    function send(what?: File | string) {
        const ask = { item, row, what };
        onclose();
        pictureAsk.now = ask;
    }
    function remove() {
        item.image = '';
        delete (item as { imageLink?: string }).imageLink;
    }
</script>

<style>
    .picture-line { margin-bottom:6px; }
    .picture-line .picture { margin:0; flex:1.6; }
    .picture-line .off { flex:none; width:34px; }
    form { display:flex; gap:5px; margin-bottom:6px; }
    form input { flex:1; min-width:0; padding:0 10px; }
    form button { padding:0 14px; }
</style>
