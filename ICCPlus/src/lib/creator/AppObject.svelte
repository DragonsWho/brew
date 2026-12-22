{#if (row.isEditModeOn || choice.isEditModeOn) && own}
    <EditObject {row} {choice} {index} {bCreatorMode} {isBackpack} {mainDiv} {isSearch} />
{:else if !row.isEditModeOn}
    <PlayerObject {row} {choice} {windowWidth} {bCreatorMode} {preloadImages} {isBackpack} {mainDiv} {isSearch} tools={own && (app.useChoiceEditBtn || canEdit || onPage) ? tools : undefined} edit={canEdit ? { text, score, pocket, click } : undefined} />
{/if}
{#snippet tools()}
    {#if onPage}<CardTools {row} {choice} number={index + 1} />{:else}
    {#if app.useChoiceEditBtn}
        <div class="choice-edit-button">
            <IconButton onclickcapture={() => choice.isEditModeOn = true} size="button"><i class="mdi mdi-wrench"></i></IconButton>
        </div>
    {/if}
    {#if canEdit && lab('rules')}<RuleKey data={choice} />{/if}
    {/if}
{/snippet}
{#snippet text(prop: 'title' | 'text')}
    <InPlaceText item={choice} {prop} isOn={lab('in-place-text')} />
{/snippet}
{#snippet score(item: Score, view: Snippet<[Score, boolean?]>)}
    {#if lab('quick-prices')}
        {#if !inPocket(item)}<InPlaceScore score={item} {choice}>{@render view(item, isHidden(item))}</InPlaceScore>{/if}
    {:else}
        {@render view(item)}
    {/if}
{/snippet}
{#snippet pocket()}
    {#if lab('quick-prices')}<HiddenPrices {choice} />{/if}
{/snippet}

<script lang="ts">
    import IconButton from '@smui/icon-button';
    import type { Snippet } from 'svelte';
    import type { Choice, Row, Score } from '$core/store/types';
    import { app } from '$core/store/state/app.svelte';
    import PlayerObject from '$core/viewer/AppObject.svelte';
    import EditObject from './EditObject.svelte';
    import { lab } from './lab/flags.svelte';
    import HiddenPrices from './lab/HiddenPrices.svelte';
    import InPlaceScore from './lab/InPlaceScore.svelte';
    import RuleKey from './lab/RuleKey.svelte';
    import InPlaceText from './lab/InPlaceText.svelte';
    import CardTools from './lab/CardTools.svelte';
    import { cardClick } from './lab/card-click';
    import { askWhy } from './lab/rule.svelte';
    import { inPocket, isHidden } from './lab/price.svelte';

    const { row, choice, index, windowWidth, bCreatorMode, preloadImages = false, isBackpack = false, mainDiv, isSearch = false }: { row: Row; choice: Choice; index: number; windowWidth: number; bCreatorMode: boolean; preloadImages?: boolean; isBackpack?: boolean; mainDiv?: HTMLDivElement; isSearch?: boolean } = $props();
    // Result and group rows show choices of other rows: those are edited where they are.
    let own = $derived(!row.isResultRow && !row.isGroupRow);
    let onPage = $derived(bCreatorMode && own && !isSearch && !isBackpack && lab('page-tools') && lab('floating-tools'));
    const click = (e: MouseEvent, select: () => void) => cardClick(e, () => {
        select();
        askWhy(e, choice, row);
    });
    let canEdit = $derived(bCreatorMode && own && !isSearch && (lab('in-place-text') || lab('quick-prices')));
</script>
