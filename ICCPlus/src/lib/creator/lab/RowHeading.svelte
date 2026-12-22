<script lang="ts">
    import { tick } from 'svelte';
    import { app } from '$core/store/state/app.svelte';
    import type { Row } from '$core/store/types';
    import { lab } from './flags.svelte';
    import MoveHandle from './MoveHandle.svelte';
    import RuleKey from './RuleKey.svelte';
    import Tiptap from '../../store/Tiptap.svelte';

    const { row, number, movable, folded }: {
        row: Row; number: number; movable: boolean; folded: boolean;
    } = $props();

    // Avoid mounting hundreds of rich editors when opening a large project.
    let editing = $state(false);
    let title: HTMLDivElement;
    async function editTitle() {
        editing = true;
        await tick();
        title.querySelector<HTMLElement>('[contenteditable=true]')?.focus();
    }
</script>

<div class="row-heading">
    {#if movable}<MoveHandle kind="row" {number} />{/if}
    {#if folded && row.image}<img class="thumb" src={row.image} alt="" loading="lazy" decoding="async" />{/if}
    <div class="inline-title" bind:this={title}>
        {#if !app.useTextEditor}
            <input aria-label="Row Title" placeholder={`Row ${number}`} bind:value={row.title}/>
        {:else if row.isEditModeOn || row.isSimpleEditMode || editing}
            <Tiptap data={row} dataProp="title" label="Row Title" />
        {:else}
            <button class="read-title" title="Edit row title" onclick={editTitle}>
                {row.title.replace(/<[^>]*>/g, '') || `Row ${number}`}
            </button>
        {/if}
    </div>
    {#if lab('rules')}<RuleKey data={row} inBar />{/if}
    {#if folded}<span class="count">{row.objects.length} {row.objects.length === 1 ? 'choice' : 'choices'}</span>{/if}
</div>
<input class="row-note" aria-label="Row note" placeholder="Add a note…" title="Author note · saved in the project file"
    value={row.editorNote ?? ''} oninput={(event) => {
        if (event.currentTarget.value) row.editorNote = event.currentTarget.value;
        else delete row.editorNote;
    }} />

<style>
    .row-heading { display:flex; align-items:center; gap:8px; min-width:0; }
    button, input { background:transparent; border:0; border-radius:6px; color:inherit; }
    button:hover, input:hover { background:#80808d26; }
    input:focus { background:var(--input); outline:1px solid currentColor; }
    input::placeholder { color:inherit; opacity:.72; }
    .count { white-space:nowrap; font:500 13px system-ui; opacity:.8; }
    .thumb { width:52px; height:36px; object-fit:cover; border-radius:6px; }
    .inline-title { flex:1; min-width:0; display:flex; align-items:center; flex-wrap:wrap; }
    .inline-title input, .read-title { font:500 19px/1.35 system-ui; padding:6px 8px; text-align:left; width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .row-note { justify-self:center; font:14px system-ui; width:min(100%,360px); padding:8px 12px; text-align:center; }
    .row-note:focus { text-align:left; }
</style>
