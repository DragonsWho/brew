<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="Point Types" noun="Point Type" idType="point" items={app.pointTypes} map={pointTypeMap} cardHeight={680} boxHeight={528}
    escapeKeyAction={dlgVariables.currentDialog === 'none' ? 'close' : ''}
    make={newPoint} onclone={() => {}}
>
    {#snippet tools(point)}
        <Wrapper text="Open Point Settings">
            <IconButton class="mdi mdi-cog" onclickcapture={() => {dlgVariables.currentDialog = 'appPointSettings'; dlgVariables.point = point}} />
        </Wrapper>
    {/snippet}
    {#snippet card(point)}
        <PointForm {point} />
    {/snippet}
</SlotDialog>

<script lang="ts">
    import IconButton from '@smui/icon-button';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, pointTypeMap } from '$core/store/state/app.svelte';
    import { dlgVariables } from '$core/store/state/ui.svelte';
    import type { PointType } from '$core/store/types';
    import PointForm from './PointForm.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    let { open, onclose, category, showAll, slots }: SlotDialogProps = $props();

    function newPoint(id: string, category: number): PointType {
        const name = `Point ${app.pointTypes.length + 1}`;
        return { id, name, startingSum: 0, initValue: 0, activatedId: '', beforeText: `${name}:`, afterText: '', category };
    }
</script>
