<PlayerRow {row} {windowWidth} {preloadImages} {isBackpack} {mainDiv} {card} {measure}
    open={row.isEditModeOn && bCreatorMode} rowClass={app.useChoiceEditBtn ? 'row-edit-button__wrapper' : ''}
    head={row.isEditModeOn || row.isSimpleEditMode ? head : undefined}
    tools={app.useChoiceEditBtn ? tools : undefined}
    tail={!lab('insert-choice') && row.isEditModeOn && !row.isResultRow && !row.isGroupRow ? tail : undefined}
/>
{#snippet head()}
    <EditRow row={row} width={width} />
{/snippet}
{#snippet tools()}
    <div class="row-edit-button" style="width: auto; margin-right: {getStyling('privateRowIsOn', row).rowMargin}%;">
        <IconButton onclickcapture={() => row.isSimpleEditMode = true} size="button"><i class="mdi mdi-wrench"></i></IconButton>
    </div>
{/snippet}
{#snippet card(choice: Choice, index: number, isBackpack: boolean)}
    <AppObject {row} {choice} {index} {windowWidth} {bCreatorMode} {preloadImages} {isBackpack} {mainDiv} />
{/snippet}
{#snippet tail()}
    <div class="p-2 {responsiveColClass(row.objectWidth, row.preserveWidth, $winWidth)}">
        <Wrapper text="L: Create New Single Choice<br>R: Paste Choice">
            <button type="button" class="create-box col-12" style="min-height: 651px; font-size: 40px;" onclickcapture={() => addChoice(row)} oncontextmenu={(e: MouseEvent) => {
                e.preventDefault();
                pasteObject(row, -1);
                (e.currentTarget as HTMLElement)?.blur();
            }} aria-label="Create New Choice">
                <i class="mdi mdi-plus-thick"></i>
            </button>
        </Wrapper>
    </div>
{/snippet}

<script lang="ts">
    import { lab } from './lab/flags.svelte';
    import AppObject from './AppObject.svelte';
    import EditRow from './EditRow.svelte';
    import PlayerRow from '$core/viewer/AppRow.svelte';
    import IconButton from '@smui/icon-button';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, winWidth } from '$core/store/state/app.svelte';
    import { getStyling } from '$core/store/styling/styling';
    import { responsiveColClass } from '$core/store/layout/columns';
    import { addChoice } from '$lib/store/editor/rows';
    import { pasteObject } from '$lib/store/editor/clipboard';
    import type { Choice, Row } from '$core/store/types';

    const { row, bCreatorMode, windowWidth, preloadImages = false, isBackpack = false, mainDiv }: { row: Row; bCreatorMode: boolean; windowWidth: number; preloadImages?: boolean; isBackpack?: boolean; mainDiv?: HTMLDivElement } = $props();

    let width = $state(0);
    function measure(el: HTMLDivElement) {
        const observer = new ResizeObserver(() => { width = el.clientWidth; });
        observer.observe(el);
        return () => observer.disconnect();
    }
</script>
