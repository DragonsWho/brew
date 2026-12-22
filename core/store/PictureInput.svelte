<!-- Picks an image: click or drop a file. `value` is the image to show, '' for none. -->
<div class="text-center" bind:clientWidth={width}>
    <label class="zone" class:empty={!value} class:over={isOver} style:height="{width}px"
        ondragover={(e) => { e.preventDefault(); isOver = true; }}
        ondragleave={() => isOver = false}
        ondrop={(e) => { e.preventDefault(); isOver = false; read(e.dataTransfer?.files); }}
    >
        {#if value}
            <img src={value} alt="" draggable="false" />
        {:else}
            <span class="hint" style:font-size="{Math.min(0.04 * width, 21)}px">
                <span>Drag an image or <br>click here to select a file</span>
            </span>
        {/if}
        <input bind:this={input} type="file" accept="image/*, image/avif" onchange={() => read(input.files)} />
    </label>
    {#if value}
        <Button variant="raised" onclick={onremove}>
            <Label>Remove Photo</Label>
        </Button>
    {/if}
</div>

<script lang="ts">
    import Button, { Label } from '@smui/button';

    let { value, onpick, onremove }: { value: string; onpick: (image: string) => void; onremove: () => void } = $props();

    let input: HTMLInputElement;
    let width = $state(0);
    let isOver = $state(false);

    function read(files: FileList | null | undefined) {
        const file = files?.[0];
        if (!file?.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => onpick(reader.result as string);
        reader.readAsDataURL(file);
        input.value = ''; // so that the same file can be picked again
    }
</script>

<style>
    .zone { display: flex; align-items: center; justify-content: center; cursor: pointer; overflow: hidden; }
    .empty { background-color: rgba(200,200,200,0.25); }
    .over { filter: brightness(0.5); }
    img { width: 100%; height: 100%; object-fit: contain; }
    input { display: none; }
    .hint {
        display: flex; align-items: center; justify-content: center;
        width: calc(100% - 2.5em); height: calc(100% - 2.5em); padding: 0.5em;
        border: 0.3em dashed rgba(66,66,66,0.15); border-radius: 8px;
    }
    .hint span { font-size: 2em; line-height: 1.5; }
</style>
