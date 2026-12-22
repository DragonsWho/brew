{#if (row.isEditModeOn || choice.isEditModeOn) && own}
    <EditObject {row} {choice} {index} {bCreatorMode} {isBackpack} {mainDiv} {isSearch} />
{:else if !row.isEditModeOn}
    <PlayerObject {row} {choice} {windowWidth} {bCreatorMode} {preloadImages} {isBackpack} {mainDiv} {isSearch} tools={app.useChoiceEditBtn && own ? tools : undefined} edit={canEdit ? { text, score, click: cardClick, showsHidden } : undefined} />
{/if}
{#snippet tools()}
    <div class="choice-edit-button">
        <IconButton onclickcapture={() => choice.isEditModeOn = true} size="button"><i class="mdi mdi-wrench"></i></IconButton>
    </div>
{/snippet}
{#snippet text(prop: 'title' | 'text')}
    <InPlaceText {choice} {prop} isOn={lab('in-place-text')} />
{/snippet}
{#snippet score(item: Score, view: Snippet<[Score]>)}
    {#if lab('quick-prices')}
        <InPlaceScore score={item} {choice}>{@render view(item)}</InPlaceScore>
    {:else}
        {@render view(item)}
    {/if}
{/snippet}

<script lang="ts">
    import IconButton from '@smui/icon-button';
    import type { Snippet } from 'svelte';
    import type { Choice, Row, Score } from '$core/store/types';
    import { app, pointTypeMap } from '$core/store/state/app.svelte';
    import PlayerObject from '$core/viewer/AppObject.svelte';
    import EditObject from './EditObject.svelte';
    import { lab } from './lab/flags.svelte';
    import InPlaceScore from './lab/InPlaceScore.svelte';
    import InPlaceText from './lab/InPlaceText.svelte';
    import { cardClick } from './lab/card-click';

    const { row, choice, index, windowWidth, bCreatorMode, preloadImages = false, isBackpack = false, mainDiv, isSearch = false }: { row: Row; choice: Choice; index: number; windowWidth: number; bCreatorMode: boolean; preloadImages?: boolean; isBackpack?: boolean; mainDiv?: HTMLDivElement; isSearch?: boolean } = $props();
    // Result and group rows show choices of other rows: those are edited where they are.
    let own = $derived(!row.isResultRow && !row.isGroupRow);
    // Prices the player does not see stay on the card, dimmed; those of rarely used points only in the form.
    const showsHidden = (score: Score) => lab('quick-prices') && !!score.id && !pointTypeMap.get(score.id)?.editorHidden;
    let canEdit = $derived(bCreatorMode && own && !isSearch && (lab('in-place-text') || lab('quick-prices')));
</script>
