<!-- The picture of a row or a card in its window: a file, or a copied picture with Ctrl+V, goes into the frame on the page (PictureTools.svelte).
     No links: a game must not hang on other sites. -->
<div class="line picture-line">
    {#if item.image}
        <button class="picture" style:flex="1.5" style:margin="0" title="Fit it in its frame" onclick={() => send()}><img src={item.image} alt="" />Fit</button>
        <button title={t(HOW)} onclick={() => file.click()}>Replace</button>
        <button style:flex="0 0 34px" title="Remove the picture" aria-label="Remove the picture" onclick={remove}><Icon name="x" /></button>
    {:else}
        <button title={t(HOW)} onclick={() => file.click()}>Add a picture</button>
    {/if}
    {#if showsScene(item)}<button style:flex="0 0 38px" aria-label="Scene" aria-pressed={!!item.scene} title="Scene: a background and somebody on it, changing with the choices" onclick={openScene}><svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><path d={TOOLS.scene.path}/></svg></button>{/if}
</div>
{#if !item.image && !isTouch()}<small>Or copy one anywhere and press Ctrl+V.</small>{/if}
<input type="file" accept="image/*" hidden bind:this={file} onchange={() => { if (file.files?.[0]) send(file.files[0]); }} />

<script lang="ts">
    import Icon from './Icon.svelte';
    import { t } from '$lib/store/editor/words.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { isTouch } from './phone.svelte';
    import { TOOLS } from './bar.svelte';
    import { pictureAsk } from './price.svelte';
    import { sceneEdit, showsScene } from './scene.svelte';

    let { item, row, onclose }: { item: Row | Choice; row: Row; onclose: () => void } = $props();
    const HOW = 'A file from your computer. A copied picture: Ctrl+V';
    let file: HTMLInputElement;
    /** Nothing: the picture that is there. */
    function send(what?: File) {
        const ask = { item, row, what };
        onclose();
        pictureAsk.now = ask;
    }
    function openScene() {
        const open = { row, choice: item === row ? undefined : item as Choice };
        onclose();
        sceneEdit.open = open;
    }
    function remove() {
        item.image = '';
        delete (item as { imageLink?: string }).imageLink;
    }
</script>

<style>
    .picture-line { margin-bottom:6px; }
</style>
