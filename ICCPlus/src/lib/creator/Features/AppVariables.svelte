<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="Variables" noun="Variable" idType="variable" items={app.variables} map={variableMap} cardHeight={252} boxHeight={210}
    make={(id, category) => ({ id, isTrue: false, category })}
>
    {#snippet card(variable)}
        <div class="row gy-4 p-3">
            <div class="col-12">
                <CategorySelect item={variable} type="variable" />
            </div>
            <div class="col-sm-6 col-12">
                <IdField item={variable} map={variableMap} kind="variable" />
            </div>
            <div class="col-sm-6 col-12">
                <Textfield bind:value={() => variable.isTrue ? 'true' : 'false', () => {}} label="Status" variant="filled" disabled />
            </div>
        </div>
    {/snippet}
</SlotDialog>

<script lang="ts">
    import Textfield from '$core/custom/textfield/index';
    import { app, variableMap } from '$core/store/state/app.svelte';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    let { open, onclose, category, showAll, slots }: SlotDialogProps = $props();
</script>
