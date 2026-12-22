<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="Groups" noun="Group" idType="group" items={app.groups} map={groupMap} cardHeight={334} boxHeight={290}
    make={(id, category) => ({ id, name: `Group ${app.groups.length + 1}`, category, elements: [], rowElements: [] })}
    onclone={(group) => members(group).forEach((member) => join(member, group.id))}
    onremove={(group) => {
        members(group).forEach((member) => drop(member.groups, group.id));
        app.soundEffects.forEach((sfx) => drop(sfx.groups, group.id));
    }}
>
    {#snippet card(group)}
        <div class="row gy-4 p-3">
            <div class="col-12">
                <CategorySelect item={group} type="group" />
            </div>
            <div class="col-sm-6 col-12">
                <IdField item={group} map={groupMap} kind="group" label="Group Id" />
            </div>
            <div class="col-sm-6 col-12">
                <Textfield bind:value={group.name} label="Group Name" variant="filled" />
            </div>
            <div class="col-sm-6 col-12">
                <CustomChipInput acValue={group.rowElements} acOptions={getRows()} inputLabel="Row Id" getLabel={getRowLabel} onSelected={setRowElement} onDeselected={releaseRowElement} selectProp={group} />
            </div>
            <div class="col-sm-6 col-12">
                <CustomChipInput acValue={group.elements} acOptions={getSelectables()} inputLabel="Choice Id" getLabel={getChoiceLabel} onSelected={setChoiceElement} onDeselected={releaseChoiceElement} selectProp={group}/>
            </div>
        </div>
    {/snippet}
</SlotDialog>

<script lang="ts">
    import Textfield from '$core/custom/textfield/index';
    import CustomChipInput from '$lib/store/CustomChipInput.svelte';
    import { app, choiceMap, groupMap, rowMap } from '$core/store/state/app.svelte';
    import { getChoiceLabel } from '$core/store/text/labels';
    import type { Choice, Group, Row, SelectableAddon } from '$core/store/types';
    import { getRows, getSelectables } from '$lib/store/editor/id-lists.svelte';
    import { getRowLabel } from '$lib/store/editor/labels';
    import { add, drop } from '$lib/store/editor/objects';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    let { open, onclose, category, showAll, slots }: SlotDialogProps = $props();

    const members = (group: Group) => [...group.rowElements.map((id) => rowMap.get(id)), ...group.elements.map((id) => choiceMap.get(id)?.choice)].filter((m) => !!m);
    // Two steps: `x ??= []` gives back the plain array, a push into it would go past Svelte's proxy.
    function join(member: Row | Choice | SelectableAddon, id: string) {
        member.groups ??= [];
        add(member.groups, id);
    }
    // The chip input has already changed the group's own list; e.detail is the id, or { chipId } from a chip's cross.
    const idOf = (e: CustomEvent) => (typeof e.detail === 'object' ? e.detail.chipId : e.detail);

    function setChoiceElement(e: CustomEvent, group: Group) {
        const choice = choiceMap.get(e.detail)?.choice;
        if (choice) join(choice, group.id);
    }
    // A row is in a group with all its choices, so a choice that leaves takes the row out too.
    function releaseChoiceElement(e: CustomEvent, group: Group) {
        const found = choiceMap.get(idOf(e));
        if (!found) return;
        drop(found.choice.groups, group.id);
        drop(found.row.groups, group.id);
        drop(group.rowElements, found.row.id);
    }

    function setRowElement(e: CustomEvent, group: Group) {
        const row = rowMap.get(e.detail);
        if (!row) return;
        join(row, group.id);
        for (const choice of row.objects) {
            for (const item of [choice, ...(choice.addons ?? []).filter((addon): addon is SelectableAddon => !!addon.isSelectable)]) {
                join(item, group.id);
                add(group.elements, item.id);
            }
        }
    }
    function releaseRowElement(e: CustomEvent, group: Group) {
        const row = rowMap.get(idOf(e));
        if (!row) return;
        drop(row.groups, group.id);
        for (const choice of row.objects) {
            for (const item of [choice, ...(choice.addons ?? []).filter((addon): addon is SelectableAddon => !!addon.isSelectable)]) {
                drop(item.groups, group.id);
                drop(group.elements, item.id);
            }
        }
    }
</script>
