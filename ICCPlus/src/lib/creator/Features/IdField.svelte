<!-- The id of a listed thing: a taken id gets a suffix, an empty one is put back, references follow (refs.ts). -->
<Textfield bind:value={item.id} onfocus={() => before = item.id} onchange={commit} {label} variant="filled" {required} />

<script lang="ts" generics="T extends { id: string }">
    import Textfield from '$core/custom/textfield/index';
    import { app } from '$core/store/state/app.svelte';
    import { checkDupId } from '$core/store/text/labels';
    import { renameRefs, type Kind } from '$lib/store/editor/refs';

    let { item, map, kind, label = 'Id', required = false, onrename }: { item: T; map: any; kind: Kind; label?: string; required?: boolean; onrename?: (from: string, id: string) => void } = $props();
    let before = '';

    function commit() {
        if (item.id === '') item.id = before;
        if (item.id === before) return;
        item.id = checkDupId(item.id, map);
        map.set(item.id, item);
        map.delete(before);
        renameRefs(app, { [kind]: new Map([[before, item.id]]) });
        onrename?.(before, item.id);
        before = item.id;
    }
</script>
