{#if isShown}
    <div class={objectWidthClass()}>
        <div class:fullHeight={fullHeight} class:position-relative={!!tools} class="d-flex">
            {@render tools?.()}
            <ViewObject row={row} choice={choice} windowWidth={windowWidth} bCreatorMode={bCreatorMode} preloadImages={preloadImages} isBackpack={isBackpack} mainDiv={mainDiv} isSearch={isSearch} {edit} />
        </div>
    </div>
{/if}

<script lang="ts">
    import type { Snippet } from 'svelte';
	import type { Choice, Row } from '../store/types';
	import { pageWidth } from '../store/state/app.svelte';
	import { getStyling } from '../store/styling/styling';
	import { checkRequirements } from '../store/engine/requirements';
	import { responsiveColClass } from '../store/layout/columns';
    import ViewObject, { type CardEdit } from '../shared/ViewObject.svelte';
    
    const { row, choice, windowWidth, bCreatorMode = false, preloadImages = false, isBackpack = false, mainDiv, isSearch = false, tools, edit }: { row: Row, choice: Choice, windowWidth: number, bCreatorMode?: boolean, preloadImages?: boolean, isBackpack?: boolean, mainDiv?: HTMLDivElement, isSearch?: boolean, tools?: Snippet, edit?: CardEdit } = $props();
	const winWidth = pageWidth();
    let objectStyle = $derived(getStyling('privateObjectIsOn', row, choice));
    let filterStyle = $derived(getStyling('privateFilterIsOn', row, choice));
    
    let fullHeight = $derived(objectStyle.objectHeight && !isSearch);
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