<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="{isRow ? 'Row' : 'Choice'} Design Groups" noun="Design Group" idType="design" {items} {map} cardHeight={482} boxHeight={450}
    escapeKeyAction={edited ? '' : 'close'}
    make={(id, category) => ({ id, name: `Design Group ${items.length + 1}`, activatedId: '', category, elements: [], backpackElements: [], groupElements: [], styling: {} })}
    onclone={(design) => lists(design).forEach((list) => add(list(true), design.id))}
    onremove={(design) => lists(design).forEach((list) => drop(list(), design.id))}
>
    {#snippet tools(group)}
        <Wrapper text="Open Design Settings">
            <IconButton class="mdi mdi-pencil" onclickcapture={() => edited = group} />
        </Wrapper>
    {/snippet}
    {#snippet card(group)}
        <div class="row gy-4 p-3">
            <div class="col-12">
            <CategorySelect item={group} type={type} />
        </div>
            <div class="col-sm-6 col-12">
                <IdField item={group} {map} kind={isRow ? 'rowDesign' : 'choiceDesign'} />
            </div>
            <div class="col-sm-6 col-12">
                <Textfield bind:value={group.name} label="Name" variant="filled" />
            </div>
            <div class="col-12">
                <Wrapper text="Enter a Choice ID or Global Requirement ID.">
                    <Textfield bind:value={group.activatedId} label="Id Needed to Show" variant="filled" />
                </Wrapper>
            </div>
            <div class="col-12">
                <CustomChipInput acValue={group.groupElements} acOptions={getGroups()} inputLabel="Group Id" getLabel={getGroupLabel} onSelected={setGroup} onDeselected={releaseGroup} selectProp={group}/>
            </div>
            <div class="col-12">
                <CustomChipInput acValue={group.elements} acOptions={isRow ? getRows() : getChoices()} inputLabel={isRow ? 'Row Id' : 'Choice Id'} getLabel={isRow ? getRowLabel : getChoiceLabel} onSelected={setMember} onDeselected={releaseMember} selectProp={group}/>
            </div>
            <div class="col-12">
                <CustomChipInput acValue={group.backpackElements} acOptions={isRow ? getBackpackRows() : getBackpackChoices()} inputLabel={isRow ? 'Backpack Row Id' : 'Backpack Choice Id'} getLabel={isRow ? getRowLabel : getChoiceLabel} onSelected={setMember} onDeselected={releaseMember} selectProp={group}/>
            </div>
        </div>
    {/snippet}
</SlotDialog>
{#if edited}
    <AppPrivateDesign open={true} onclose={() => edited = undefined} data={edited} isRow={isRow} />
{/if}

<script lang="ts">
    import IconButton from '@smui/icon-button';
    import Textfield from '$core/custom/textfield/index';
    import { Wrapper } from '$core/custom/tooltip/index';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import { app, choiceMap, groupMap, objectDesignMap, rowDesignMap, rowMap } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import type { ObjectDesignGroup, RowDesignGroup } from '$core/store/types';
    import { getRows, getChoices, getBackpackRows, getBackpackChoices, getGroups } from '$lib/store/editor/id-lists.svelte';
    import { getRowLabel, getGroupLabel } from '$lib/store/editor/labels';
    import { add, drop } from '$lib/store/editor/objects';
    import AppPrivateDesign from './AppPrivateDesign.svelte';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    type Design = RowDesignGroup | ObjectDesignGroup;
    let { open, onclose, category, showAll, slots, isRow }: SlotDialogProps & { isRow: boolean } = $props();
    app.rowDesignGroups ??= [];
    app.objectDesignGroups ??= [];
    let edited = $state<Design>();
    let type = $derived(isRow ? 'rDesign' : 'cDesign');
    let items: Design[] = $derived(isRow ? app.rowDesignGroups! : app.objectDesignGroups!);
    let map: any = $derived(isRow ? rowDesignMap : objectDesignMap);

    // The list of design ids on a row, a choice or a group (made on demand).
    function member(id: string, make = false): string[] | undefined {
        if (isRow) {
            const row = rowMap.get(id);
            return row && (row.rowDesignGroups ??= make ? [] : undefined);
        }
        const choice = choiceMap.get(id)?.choice;
        return choice && (choice.objectDesignGroups ??= make ? [] : undefined);
    }
    function ofGroup(id: string, make = false): string[] | undefined {
        const group = groupMap.get(id);
        return group && (group.designGroups ??= make ? [] : undefined);
    }
    const lists = (design: Design) => [
        ...[...design.elements, ...design.backpackElements].map((id) => (make?: boolean) => member(id, make)),
        ...(design.groupElements ?? []).map((id) => (make?: boolean) => ofGroup(id, make)),
    ];

    // The chip input has already changed the design's own list; e.detail is the id, or { chipId } from a chip's cross.
    const idOf = (e: CustomEvent) => (typeof e.detail === 'object' ? e.detail.chipId : e.detail);
    const setMember = (e: CustomEvent, design: Design) => add(member(e.detail, true), design.id);
    const releaseMember = (e: CustomEvent, design: Design) => drop(member(idOf(e)), design.id);
    const setGroup = (e: CustomEvent, design: Design) => add(ofGroup(e.detail, true), design.id);
    const releaseGroup = (e: CustomEvent, design: Design) => drop(ofGroup(idOf(e)), design.id);
</script>
