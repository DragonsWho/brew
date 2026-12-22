<!-- All settings of a row or a card at the side of the page. -->
{#if isThere}
    <SideDrawer title={choice ? choiceName(choice) : rowName(row)} label={choice ? 'All settings of the card' : 'All settings of the row'} {onclose}>
        <div class="form">
            {#key choice ?? row}
                {#if choice}<EditObject {row} {choice} index={row.objects.indexOf(choice)} bCreatorMode inDrawer />
                {:else}<EditRow {row} width={400} inDrawer />{/if}
            {/key}
        </div>
    </SideDrawer>
{/if}

<script lang="ts">
    import { app } from '$core/store/state/app.svelte';
    import type { Choice, Row } from '$core/store/types';
    import { choiceName, rowName } from '$lib/store/editor/labels';
    import EditObject from '../EditObject.svelte';
    import EditRow from '../EditRow.svelte';
    import SideDrawer from './SideDrawer.svelte';

    let { row, choice, onclose }: { row: Row; choice?: Choice; onclose: () => void } = $props();
    const isThere = $derived(app.rows.includes(row) && (!choice || row.objects.includes(choice)));
    $effect(() => { if (!isThere) onclose(); });
</script>

<style>
    .form { padding:0 6px 30px; }
    .form :global(.mdc-card) { box-shadow:none !important; margin:0 !important; background:transparent; }
    .form :global(.studio-row-form) { max-width:none !important; margin:0 !important; }
    .form :global(.toolbar) { background:transparent !important; }
    .form :global(:is(.choice-active-button, .choice-arrow)) { display:none; }
</style>
