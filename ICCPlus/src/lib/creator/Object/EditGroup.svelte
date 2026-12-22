<!-- One group (or design group) of a choice or a selectable addon. -->
<Autocomplete
    options={isDesign ? getDesignGroups() : getGroups()}
    getOptionLabel={(id: string) => { const group = map.get(id); return group ? `${group.id} | ${group.name}` : ''; }}
    bind:value={(choice[kind] as string[])[index]}
    label={isDesign ? 'Design Group' : 'Group'}
    toggle={true}
    showMenuWithNoInput={true}
    textfield$variant="filled"
    class="col-12"
    onSMUIAutocompleteSelected={(e: CustomEvent) => joined(choice, kind, e.detail)}
    onSMUIAutocompleteDeselected={(e: CustomEvent) => left(choice, kind, e.detail)}
/>

<script lang="ts">
    import Autocomplete from '$core/custom/autocomplete/Autocomplete.svelte';
    import { groupMap, objectDesignMap } from '$core/store/state/app.svelte';
    import { getDesignGroups, getGroups } from '$lib/store/editor/id-lists.svelte';
    import { joined, left } from '$lib/store/editor/objects';
    import type { Choice, SelectableAddon } from '$core/store/types';

    let { choice, index, kind = 'groups' }: { choice: Choice | SelectableAddon; index: number; kind?: 'groups' | 'objectDesignGroups' } = $props();
    const isDesign = $derived(kind === 'objectDesignGroups');
    const map = $derived(isDesign ? objectDesignMap : groupMap);
</script>
