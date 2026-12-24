<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { app, objectWidths } from '$core/store/state/app.svelte';
    import { dlgVariables, imgDialog } from '$core/store/state/ui.svelte';
    import type { Row } from '$core/store/types';

    const { row, templates, update }: {
        row: Row;
        templates: { text: string; value: number }[];
        update: (fields: Partial<Pick<Row, 'template' | 'objectWidth' | 'allowedChoices'>>) => void;
    } = $props();

    function changeLimit(input: HTMLInputElement) {
        const allowedChoices = Math.max(0, Math.trunc(input.valueAsNumber || 0));
        input.value = String(allowedChoices);
        update({ allowedChoices });
    }

    function openImage() {
        imgDialog.currentDialog = 'appImageUpload';
        imgDialog.data = row;
        imgDialog.imgProp = 'image';
    }
</script>

<div class="row-layout">
    {#if row.isButtonRow}
        <button onclick={() => { dlgVariables.currentDialog = 'appButtonSettings'; dlgVariables.row = row; }}>Button settings</button>
    {:else}
        <button onclick={openImage}>
            {#if row.image && !app.hideImages}
                <img src={row.image} alt="" loading="lazy"/>
            {:else}
                <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                    <rect x="2" y="3" width="16" height="14" rx="2"/>
                    <circle cx="7" cy="8" r="1.4"/>
                    <path d="M3 15l4-4 3 3 4-5 4 5"/>
                </svg>
            {/if}
            {row.image ? 'Change image' : 'Add image'}
        </button>
    {/if}
    <label>
        Template
        <span class="placement">
            <svg width="21" height="20" viewBox="0 0 22 20" fill="currentColor" aria-hidden="true">
                <rect x="1" y="1" width="20" height="18" rx="2" stroke="currentColor" fill="none"/>
                {#if row.template === 2 || row.template === 3}
                    <rect x={row.template === 2 ? 12 : 3} y="3" width="7" height="14" rx="1"/>
                {:else}
                    <rect x="3" y={row.template === 1 ? 3 : row.template === 4 ? 11 : 7} width="16" height="6" rx="1"/>
                {/if}
            </svg>
            <select aria-label="Template" bind:value={() => row.template, template => update({ template })}>
                {#each templates as template}
                    <option value={template.value}>{t(template.text)}</option>
                {/each}
            </select>
        </span>
    </label>
    <label>
        Choices per row
        <select aria-label="Choices per row" bind:value={() => row.objectWidth, objectWidth => update({ objectWidth })}>
            {#each objectWidths as width}
                <option value={width.value}>{t(width.text)}</option>
            {/each}
            {#if !objectWidths.some((width) => width.value === row.objectWidth)}<option value={row.objectWidth}>{row.objectWidth}</option>{/if}
        </select>
    </label>
    <label>
        Allowed Choices
        <span class="limit">
            <input type="number" aria-label="Allowed Choices" min="0" value={row.allowedChoices} title="0 means no limit"
                onchange={(event) => changeLimit(event.currentTarget)}/>
            {#if row.allowedChoices === 0}<span>No limit</span>{/if}
        </span>
    </label>
</div>

<style>
    .row-layout { display:grid; grid-template-columns:auto 162px 134px 134px; gap:12px; align-items:end; }
    label { display:grid; gap:5px; min-width:0; font:500 13px/1.3 system-ui; text-align:left; }
    button, select, input {
        width:100%; height:38px; min-width:0; padding:0 10px; border:1px solid #75788780;
        border-radius:7px; font:500 14px system-ui; color:inherit; background:var(--input);
    }
    button { display:flex; justify-content:center; align-items:center; gap:8px; }
    button:hover, select:hover, input:hover { border-color:currentColor; }
    button:has(img) { height:60px; padding:3px 8px 3px 3px; }
    img { width:52px; height:52px; object-fit:cover; border-radius:4px; }
    select { appearance:auto; cursor:pointer; }
    option { background:var(--panel); color:var(--ink); }
    .placement, .limit { position:relative; display:block; }
    .placement svg, .limit span { position:absolute; top:50%; transform:translateY(-50%); pointer-events:none; }
    .placement svg { left:10px; }
    .placement select { padding-left:39px; }
    .limit span { left:11px; font:500 14px system-ui; pointer-events:none; }
    .limit:has(span) input:not(:focus) { color:transparent; }
    input:focus + span { display:none; }
    @container (max-width:650px) {
        .row-layout { width:100%; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
        .placement svg { display:none; }
        .placement select { padding-left:8px; }
    }
    @container (max-width:310px) { .row-layout { grid-template-columns:1fr; } }
</style>
