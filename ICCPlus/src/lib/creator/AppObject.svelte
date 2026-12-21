{#if (row.isEditModeOn || choice.isEditModeOn) && !row.isResultRow && !row.isGroupRow}
    <EditObject row={row} choice={choice} index={index} bCreatorMode={bCreatorMode} isBackpack={isBackpack} mainDiv={mainDiv} isSearch={isSearch} />
{:else if !row.isEditModeOn && isShown}
    <div class={objectWidthClass()}>
        <div class:fullHeight={fullHeight} class:position-relative={app.useChoiceEditBtn && !row.isResultRow && !row.isGroupRow} class="d-flex">
            {#if app.useChoiceEditBtn && !row.isResultRow && !row.isGroupRow}
                <div class="choice-edit-button">
                    <IconButton onclickcapture={() => choice.isEditModeOn = true} size="button"><i class="mdi mdi-wrench"></i></IconButton>
                </div>
            {/if}
            <ViewObject row={row} choice={choice} windowWidth={windowWidth} bCreatorMode={bCreatorMode} preloadImages={preloadImages} isBackpack={isBackpack} mainDiv={mainDiv} isSearch={isSearch} />
        </div>
    </div>
{/if}

<script lang="ts">
    import IconButton from '@smui/icon-button';
	import type { Choice, Row } from '$core/store/types';
	import { app, winWidth } from '$core/store/state/app.svelte';
	import { responsiveColClass } from '$lib/store/editor/layout';
	import { getStyling } from '$core/store/styling/styling';
	import { checkRequirements } from '$core/store/engine/requirements';
    import ViewObject from '$core/shared/ViewObject.svelte';
    import EditObject from './EditObject.svelte';
    
    const { row, choice, index, windowWidth, bCreatorMode, preloadImages = false, isBackpack, mainDiv, isSearch = false }: { row: Row, choice: Choice, index: number, windowWidth: number, bCreatorMode: boolean, preloadImages?: boolean; isBackpack?: boolean, mainDiv?: HTMLDivElement, isSearch?: boolean } = $props();

    let objectStyle = $derived(getStyling('privateObjectIsOn', row, choice));
    let filterStyle = $derived(getStyling('privateFilterIsOn', row, choice));
    
    let fullHeight = $derived(!row.isEditModeOn && objectStyle.objectHeight && !isSearch);
    let isEnabled = $derived.by(() => {
        return choice.isActive || checkRequirements(choice.requireds);
    });
    let isShown = $derived.by(() => {
        if (isSearch) return true;
        if (choice.isActive) {
            return !filterStyle.selFilterVisibleIsOn;
        } else if (!isEnabled) {
            return !filterStyle.reqFilterVisibleIsOn
        }
        return !filterStyle.unselFilterVisibleIsOn;
    });

    function objectWidthClass() {
        if (isSearch) return 'col-sm-6 col-12';
        const objectWidth = row.overrideWidth ? row.objectWidth : (choice.objectWidth || row.objectWidth);
        return responsiveColClass(objectWidth, row.preserveWidth, $winWidth);
    }
</script>