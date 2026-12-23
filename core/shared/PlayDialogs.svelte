{#if wordDialog.currentDialog === 'dlgCommon' && typeof wordDialog.cFunc !== 'undefined' && typeof wordDialog.context !== 'undefined'}
    <DlgCommon open onclose={() => (wordDialog.currentDialog = 'none')} closeHandler={wordDialog.cFunc} title={wordDialog.title} context={wordDialog.context} isWord={wordDialog.isWord} prevText={wordDialog.prevText} isDeselect={wordDialog.isDeselect} isForced={wordDialog.isForced} />
{/if}
{#if imgDialog.currentDialog === 'appImageUpload' && typeof imgDialog.data !== 'undefined' && typeof imgDialog.imgProp !== 'undefined'}
    <ImageUpload open onclose={() => (imgDialog.currentDialog = 'none')} imgObject={imgDialog.data} imgProp={imgDialog.imgProp} isDeselect={imgDialog.isDeselect} closeHandler={imgDialog.cFunc} />
{/if}
{#if dlgVariables.currentDialog === 'dlgCommon' && typeof dlgVariables.cFunc !== 'undefined' && typeof dlgVariables.context !== 'undefined'}
    <DlgCommon open onclose={() => (dlgVariables.currentDialog = 'none')} closeHandler={dlgVariables.cFunc} title={dlgVariables.title} context={dlgVariables.context} isWord={dlgVariables.isWord} />
{:else if dlgVariables.currentDialog === 'selectDialog' && typeof dlgVariables.choice !== 'undefined' && typeof dlgVariables.func !== 'undefined'}
    <ViewSelectDialog open onclose={() => (dlgVariables.currentDialog = 'none')} submit={dlgVariables.func} changeNum={dlgVariables.choice.multipleUseVariable} minVal={dlgVariables.choice.numMultipleTimesMinus} maxVal={dlgVariables.choice.numMultipleTimesPluss} />
{/if}

<TextTip />

<script lang="ts">
    // Dialogs the engine opens during play: a word or an answer, an image upload, a warning, "how many times".
    import TextTip from './TextTip.svelte';
    import ImageUpload from '../store/ImageUpload.svelte';
    import DlgCommon from '../viewer/DlgCommon.svelte';
    import ViewSelectDialog from './ViewSelectDialog.svelte';
    import { dlgVariables, imgDialog, wordDialog } from '../store/state/ui.svelte';
</script>
