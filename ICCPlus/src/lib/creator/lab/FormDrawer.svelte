<!-- All settings of a row or a card at the side of the page: the game stays where it is and shows every change. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && !document.querySelector('.mdc-dialog--open, .side-panel, .price-editor')) onclose(); }} />
<svelte:element this={'style'}>{'@media(min-width:1000px){.ab-0{margin-right:440px}.ab-0 .pointBar{width:calc(100% - 440px) !important;right:440px !important}aside[aria-label="Insert tools"]{right:460px !important}}'}</svelte:element>
{#if isThere}
    <aside class="drawer studio-main" aria-label={choice ? 'All settings of the card' : 'All settings of the row'}>
        <header><b>{choice ? choiceName(choice) : rowName(row)}</b><button onclick={onclose}>Done</button></header>
        <div class="form">
            {#key choice ?? row}
                {#if choice}<EditObject {row} {choice} index={row.objects.indexOf(choice)} bCreatorMode inDrawer />
                {:else}<EditRow {row} width={400} inDrawer />{/if}
            {/key}
        </div>
    </aside>
{/if}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import EditObject from '../EditObject.svelte';
    import EditRow from '../EditRow.svelte';

    let { row, choice, onclose }: { row: Row; choice?: Choice; onclose: () => void } = $props();
    const isThere = $derived(app.rows.includes(row) && (!choice || row.objects.includes(choice)));
    $effect(() => { if (!isThere) onclose(); });
</script>

<style>
    .drawer { position:fixed; z-index:59; top:0; right:0; bottom:0; width:min(440px, 100vw); display:flex; flex-direction:column; color:var(--ink); background:var(--panel); box-shadow:-3px 0 18px #0003; }
    header { display:flex; align-items:center; gap:10px; padding:12px 16px 10px; font:16px/1.4 system-ui; }
    b { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
    button { height:34px; padding:0 16px; border:0; border-radius:8px; background:var(--action); color:#fff; font:14px system-ui; }
    .form { flex:1; overflow:auto; padding:0 6px 30px; }
    .form :global(.mdc-card) { box-shadow:none !important; margin:0 !important; background:transparent; }
    .form :global(.studio-row-form) { max-width:none !important; margin:0 !important; }
    .form :global(.toolbar) { background:transparent !important; }
    .form :global(:is(.choice-active-button, .choice-arrow)) { display:none; }
    @media (prefers-reduced-motion:no-preference) {
        .drawer { animation:slide .2s ease-out; }
        @keyframes slide { from { transform:translateX(40px); opacity:0; } }
    }
</style>
