<SlotDialog
    {open} {onclose} {category} {showAll} {slots}
    title="Words" noun="Word" idType="word" items={app.words} map={wordMap} cardHeight={252} boxHeight={210}
    make={(id, category) => ({ id, replaceText: '', category })}
>
    {#snippet card(word)}
        <div class="row gy-4 p-3">
            <div class="col-12">
                <CategorySelect item={word} type="word" />
            </div>
            <div class="col-sm-6 col-12">
                <IdField item={word} map={wordMap} kind="word" label="Id that can be placed in the text" />
            </div>
            <div class="col-sm-6 col-12">
                <Textfield bind:value={word.replaceText} label="Text to replace id with" variant="filled" />
            </div>
        </div>
    {/snippet}
</SlotDialog>

<script lang="ts">
    import Textfield from '$core/custom/textfield/index';
    import { app, wordMap } from '$core/store/state/app.svelte';
    import CategorySelect from './CategorySelect.svelte';
    import IdField from './IdField.svelte';
    import SlotDialog, { type SlotDialogProps } from './SlotDialog.svelte';

    let { open, onclose, category, showAll, slots }: SlotDialogProps = $props();
</script>
