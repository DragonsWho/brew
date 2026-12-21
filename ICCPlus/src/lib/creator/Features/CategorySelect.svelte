<CustomAutocomplete
    options={app.categories.filter((cat) => cat.type === type).map((cat) => cat.idx)}
    getOptionLabel={(idx: number) => {
        const cat = categoryMap.get(`${type}_${idx}`);
        return cat ? `${cat.idx + 1}. ${cat.name}` : '';
    }}
    bindObj={item}
    bindVal="category"
    label="Category"
    toggle={true}
    showMenuWithNoInput={true}
    textfield$variant="filled"
    innerClass="w-100 p-0"
/>

<script lang="ts">
    import CustomAutocomplete from '$lib/store/CustomAutocomplete.svelte';
    import { app } from '$core/store/state/app.svelte';
    import { categoryMap } from '$lib/store/editor/state.svelte';

    let { item, type }: { item: { category?: number }; type: string } = $props();
</script>
