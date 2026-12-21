<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="Global Requirements" noun="Global Requirement" idType="req" items={app.globalRequirements!} map={globalReqMap} cardHeight={305} boxHeight={226}
    escapeKeyAction={edited ? '' : 'close'}
    make={(id, category) => ({ id, name: `Requirement ${app.globalRequirements!.length + 1}`, category, requireds: [] })} onclone={() => {}}
>
    {#snippet tools(req)}
        <Wrapper text="Add Requirement">
            <IconButton class="mdi mdi-key-plus" onclickcapture={() => edited = req} />
        </Wrapper>
    {/snippet}
    {#snippet card(req)}
        <div class="row gy-3 p-3">
            <div class="col-12">
                <CategorySelect item={req} type="globalReq" />
            </div>
            <div class="col-sm-6 col-12">
                <IdField item={req} map={globalReqMap} kind="globalReq" />
            </div>
            <div class="col-sm-6 col-12">
                <Textfield bind:value={req.name} label="Name" variant="filled" />
            </div>
        </div>
        <RequirementPanel requireds={req.requireds} />
    {/snippet}
</SlotDialog>
{#if edited}
    <AppRequirement open={true} onclose={() => edited = undefined} data={edited} />
{/if}

<script lang="ts">
    import AppRequirement from '../AppRequirement.svelte';
    import IconButton from '@smui/icon-button';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, globalReqMap } from '$core/store/state/app.svelte';
    import type { GlobalRequirement } from '$core/store/types';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';
    import RequirementPanel from './RequirementPanel.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    let { open, onclose, category, showAll, slots }: SlotDialogProps = $props();
    app.globalRequirements ??= [];
    let edited = $state<GlobalRequirement>();
</script>
