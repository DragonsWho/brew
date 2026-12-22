<PlayerRow {row} {windowWidth} {preloadImages} {isBackpack} {mainDiv} {card} {measure}
    open={(row.isEditModeOn || isPeeked) && bCreatorMode} rowClass={app.useChoiceEditBtn ? 'row-edit-button__wrapper' : ''}
    head={row.isEditModeOn || row.isSimpleEditMode ? head : undefined}
    tools={app.useChoiceEditBtn && !(lab('page-tools') && lab('floating-tools') && !isBackpack) ? tools : undefined}
    tail={!lab('insert-choice') && row.isEditModeOn && !row.isResultRow && !row.isGroupRow ? tail : plus ? add : undefined}
    edit={bCreatorMode && !isBackpack && lab('in-place-text') ? text : undefined}
/>
{#snippet text(prop: 'title' | 'titleText')}<InPlaceText item={row} {prop} isOn />{/snippet}
{#snippet add()}
    <button class="add-card" class:first={!row.objects.length} title="New card" aria-label="New card" onclick={newCard}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
{/snippet}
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
    import InPlaceText from './lab/InPlaceText.svelte';
    import { tick } from 'svelte';
    import PlayerRow from '$core/viewer/AppRow.svelte';
    import IconButton from '@smui/icon-button';
    import { Wrapper } from '$core/custom/tooltip/index';
    import { app, winWidth } from '$core/store/state/app.svelte';
    import { getStyling } from '$core/store/styling/styling';
    import { responsiveColClass } from '$core/store/layout/columns';
    import { addChoice } from '$lib/store/editor/rows';
    import { pasteObject } from '$lib/store/editor/clipboard';
    import type { Choice, Row } from '$core/store/types';

    const { row, isPeeked = false, bCreatorMode, windowWidth, preloadImages = false, isBackpack = false, mainDiv }: { row: Row; /** Its requirements are not met, but the author looks at it. */ isPeeked?: boolean; bCreatorMode: boolean; windowWidth: number; preloadImages?: boolean; isBackpack?: boolean; mainDiv?: HTMLDivElement } = $props();

    // A card more, without a trip to the toolbar.
    const plus = $derived(lab('new-page') && bCreatorMode && !isBackpack && !row.isResultRow && !row.isGroupRow && !row.isButtonRow);
    async function newCard() {
        addChoice(row);
        await tick();
        document.querySelector(`[data-card="${CSS.escape(row.objects[row.objects.length - 1].id)}"] h3 > .in-place`)?.dispatchEvent(new Event('write'));
    }

    let width = $state(0);
    function measure(el: HTMLDivElement) {
        const observer = new ResizeObserver(() => { width = el.clientWidth; });
        observer.observe(el);
        return () => observer.disconnect();
    }
</script>

<style>
    .add-card { position:absolute; left:50%; bottom:-15px; z-index:3; translate:-50% 0; width:30px; height:30px; padding:0; border:0; border-radius:50%; color:#fff; background:var(--action, #454955); box-shadow:0 2px 8px #0005; opacity:0; transition:opacity .15s, scale .15s; }
    :global([data-place-row]:hover) .add-card, .add-card:focus-visible { opacity:.55; }
    .add-card:hover { opacity:1 !important; scale:1.15; }
    .first { opacity:.55; }
    svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; }
    :global([data-place-row] .row-bg) { position:relative; }
</style>
