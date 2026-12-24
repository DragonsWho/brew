<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="d-column choice row-{row.id} choice-{choice.id} {isActive ? 'choice-selected' : 'choice-unselected'} {isEnabled ? 'choice-enabled' : 'choice-disabled'} {isSmall ? 'choice-small ' : ''}{(isActive && filterStyle.selOverlayOnImage) || (!isEnabled && filterStyle.reqOverlayOnImage) || (!isActive && backgroundStyle.isObjectBackgroundOverlay) ? 'bg-overlay ' : ''}w-100" style={objectBackground} data-card={edit ? choice.id : undefined} onclickcapture={edit ? (e) => edit.click(e, () => activateObject(e)) : activateObject}>
    {#if choice.template >= 4 || choice.template === 1 || (app.minimizeTemplate && windowWidth <= app.smallerScreenPx) || row.choicesShareTemplate}
        <div class="d-column{sAddons ? '' : ' flex-fill'} w-100 p-0 align-items-center" style={sAddons ? objectFilter : undefined}>
            {@render oriTitle()}
            {#if (choice.template === 1 || (app.minimizeTemplate && windowWidth <= app.smallerScreenPx) || row.choicesShareTemplate) && hasPicture && !row.objectImageRemoved}
                {@render choiceImage()}
            {/if}
            <div class="w-100">
                {#if edit && !row.objectTitleRemoved}
                    <h3 class="m-0" style={objectTitle}>{@render edit.text('title')}</h3>
                {:else if choice.title !== '' && !row.objectTitleRemoved}
                    {#key choiceTitleKey}
                        <h3 class="m-0" style={objectTitle}>
                            {@html clean(choiceTitleKey)}
                        </h3>
                    {/key}
                {/if}
                {@render counter(0)}
                {@render scores()}
                {@render counter(1)}
                {@render requireds()}
                {@render counter(2)}
                {#if choice.template === 5 && (!app.minimizeTemplate || windowWidth > app.smallerScreenPx) && hasPicture && !row.objectImageRemoved}
                    {@render choiceImage()}
                {/if}
                {@render choiceText()}
                {@render counter(3)}
                {#if choice.template === 4 && (!app.minimizeTemplate || windowWidth > app.smallerScreenPx) && hasPicture && !row.objectImageRemoved}
                    {@render choiceImage()}
                {/if}
            </div>
            {#if nAddons}
                <div class="d-column flex-fill p-0 w-100">
                    {@render nAddonRow()}
                </div>
            {/if}
            {@render counter(4)}
        </div>
        {@render sAddonBlock()}
    {:else}
        {#if choice.template === 2}
            <div class="d-column{sAddons ? '' : ' flex-fill'} g-0 align-items-start" style={sAddons ? objectFilter : undefined}>
                {@render oriTitle()}
                <div class="row g-0 p-0{choice.useSeperateAddon ? '' : ' flex-grow-1'}">
                    {@render imageColumn()}
                    {@render infoColumn()}
                </div>
                {@render separateAddons()}
            </div>
            {@render sAddonBlock()}
        {:else if choice.template === 3}
            <div class="d-column{sAddons ? '' : ' flex-fill'} g-0 align-items-start" style={sAddons ? objectFilter : undefined}>
                {@render oriTitle()}
                <div class="row g-0 p-0{choice.useSeperateAddon ? '' : ' flex-grow-1'}">
                    {@render infoColumn()}
                    {@render imageColumn()}
                </div>
                {@render separateAddons()}
            </div>
            {@render sAddonBlock()}
        {/if}
    {/if}
</div>

<!-- Repeated markup pieces of the templates above (snippets add no DOM of their own). -->
{#snippet oriTitle()}
    {#if row.resultShowRowTitle || isSearch}
        {#key oriTitleKey}
            <div class="col-12" style={scoreText}>
                {@html clean(oriTitleKey)}
            </div>
        {/key}
    {/if}
{/snippet}

{#snippet choiceImage()}
    {#if isAlive(choice.scene)}
        <div class="card-scene" style={objectImage} style:aspect-ratio="100 / {choice.scene!.height || CARD_HEIGHT}"><SceneLayers scene={choice.scene!} /><SceneLayers scene={choice.scene!} front /></div>
    {:else if choice.imageSourceTooltip}
        <img use:tooltip={choice.imageSourceTooltip} oncontextmenu={() => copyTooltip(choice.imageSourceTooltip)} src={choice.image} style={objectImage} alt="" loading={preloadImages ? 'eager' : 'lazy'}>
    {:else}
        <img src={choice.image} style={objectImage} alt="" loading={preloadImages ? 'eager' : 'lazy'}>
    {/if}
{/snippet}

{#snippet counter(position: number)}
    {#if choice.isSelectableMultiple && multiChoiceCounter && multiChoiceStyle.multiChoiceCounterPosition === position}
        <ViewMultiChoice isEnabled={isEnabled} row={row} choice={choice} selectedOneMore={() => handleCounter(true)} selectedOneLess={() => handleCounter(false)} />
    {/if}
{/snippet}

{#snippet scores()}
    {#if !row.objectScoreRemoved && !choice.showScoreInAddon}
        {@render edit?.pocket()}
        {#each choice.scores as score (score)}
            {#if edit}
                {@render edit.score(score, view)}
            {:else}
                {@render view(score)}
            {/if}
        {/each}
    {/if}
{/snippet}

{#snippet view(score: Score, isForced?: boolean)}
    <ViewScore score={score} row={row} choice={choice} data={choice} {isForced} />
{/snippet}

{#snippet requireds()}
    {#if !row.objectRequirementRemoved && !choice.showReqInAddon}
        {#each choice.requireds as required (required)}
            <ViewRequired required={required} scoreText={scoreText} />
        {/each}
    {/if}
{/snippet}

{#snippet choiceText()}
    {@render words()}
    {#if choice.talk && !row.objectTextRemoved}<div style={objectText}><Talk of={choice} {isEnabled} /></div>{/if}
{/snippet}
{#snippet words()}
    {#if edit && !row.objectTextRemoved}
        <p class="mb-0" style={objectText}>{@render edit.text('text')}</p>
    {:else if choice.text !== '' && !row.objectTextRemoved}
        {#key choiceTextKey}
            <p class="mb-0" style={objectText}>
                {@html clean(choiceTextKey)}
            </p>
        {/key}
    {/if}
{/snippet}

{#snippet nAddonRow()}
    <div class="row flex-fill p-0 g-0 w-100{addonJustify}">
        {#each nAddons as addon, i (addon)}
            <ViewAddon row={row} choice={choice} addon={addon} isEnabled={isEnabled} windowWidth={windowWidth} preloadImages={preloadImages} isFirst={firstAddonIndex.source === 'n' && firstAddonIndex.index === i} isBackpack={isBackpack} bCreatorMode={bCreatorMode} mainDiv={mainDiv} />
        {/each}
    </div>
{/snippet}

{#snippet sAddonBlock()}
    {#if sAddons}
        <div class="d-column flex-fill p-0 w-100">
            <div class="row flex-fill p-0 g-0 w-100{addonJustify}">
                {#each sAddons as addon, i (addon)}
                    {#if !(row.isResultRow && addon.isNotResult) && !(isSearch && addon.isNotSearchable)}
                        <ViewAddon row={row} choice={choice} addon={addon} isEnabled={isEnabled} windowWidth={windowWidth} preloadImages={preloadImages} isFirst={firstAddonIndex.source === 's' && firstAddonIndex.index === i} isBackpack={isBackpack} bCreatorMode={bCreatorMode} mainDiv={mainDiv} index={i} list={sAddons as SelectableAddon[]} />
                    {/if}
                {/each}
            </div>
        </div>
    {/if}
{/snippet}

<!-- Templates 2/3: image column and text column, placed left/right. -->
{#snippet imageColumn()}
    <div class="p-0 align-items-center" style="max-width: {choiceImageBoxWidth}%">
        {#if hasPicture && !row.objectImageRemoved}
            {@render choiceImage()}
        {/if}
    </div>
{/snippet}

{#snippet infoColumn()}
    <div class="d-column p-0 text-center" style="max-width: {100 - choiceImageBoxWidth}%">
        {#if edit && !row.objectTitleRemoved}
            <h2 class="mb-0" style={objectTitle}>{@render edit.text('title')}</h2>
        {:else if choice.title !== '' && !row.objectTitleRemoved}
            {#key choiceTitleKey}<h2 class="mb-0" style={objectTitle}>{@html clean(choiceTitleKey)}</h2>{/key}
        {/if}
        {@render counter(0)}
        {@render scores()}
        {@render counter(1)}
        {@render requireds()}
        {@render counter(2)}
        {@render choiceText()}
        {@render counter(3)}
        {#if !choice.useSeperateAddon}
            {#if nAddons}
                <div class="d-column flex-fill p-0 w-100">
                    {@render nAddonRow()}
                </div>
            {/if}
            {@render counter(4)}
        {/if}
    </div>
{/snippet}

{#snippet separateAddons()}
    {#if choice.useSeperateAddon}
        <div class="d-column flex-fill text-center w-100">
            {#if nAddons}
                {@render nAddonRow()}
            {/if}
            {@render counter(4)}
        </div>
    {/if}
{/snippet}

<script module lang="ts">
    import type { Snippet } from 'svelte';

    /** The editor's own title, text and scores in a card; `click` decides whether a click on the card selects it. */
    export type CardEdit = { text: Snippet<['title' | 'text']>; score: Snippet<[Score, Snippet<[Score, boolean?]>]>; pocket: Snippet; click: (e: MouseEvent, select: () => void) => void };
</script>

<script lang="ts">
    import { clean } from '../store/text/html';
    import { backgroundImage, border, borderImage, boxShadow, copyTooltip, corners, css, dropShadow, filterCss, filtersOf, imageCss, innerCorner, lookColor, lookGradient, ownRow, textCss, type Look } from './item-style';
    import { shownAddons } from './shown-addons';
    import ViewAddon from './ViewAddon.svelte';
    import ViewMultiChoice from './ViewMultiChoice.svelte';
    import ViewRequired from './ViewRequired.svelte';
    import ViewScore from './ViewScore.svelte';
	import type { Choice, ChoiceOptions, Row, Score, SelectableAddon } from '../store/types';
	import { app } from '../store/state/app.svelte';
	import { getStyling, hexToRgba, closestByClassPrefix } from '../store/styling/styling';
	import { checkRequirements } from '../store/engine/requirements';
	import { replaceText } from '../store/text/words';
    import { shownText } from '$core/store/text/living';
    import Talk from './Talk.svelte';
    import SceneLayers from './SceneLayers.svelte';
    import { CARD_HEIGHT, isAlive } from '../store/layout/scene';
	import { selectObject, deselectObject, selectedOneMore, selectedOneLess } from '../store/engine/select';
    import { tooltip } from '../custom/tooltip/store.svelte';
    
    const { row, choice,  windowWidth, bCreatorMode, preloadImages = false, isBackpack, mainDiv, isSearch = false, edit }: { row: Row, choice: Choice, windowWidth: number, bCreatorMode?: boolean, preloadImages?: boolean; isBackpack?: boolean, mainDiv?: HTMLDivElement, isSearch?: boolean, edit?: CardEdit } = $props();
    
    // svelte-ignore state_referenced_locally
    const options: ChoiceOptions = {linkedObjects: [], mainDiv: mainDiv, bCreatorMode: bCreatorMode, isBackpack: isBackpack, isOverDlg: false, isOverImg: false};
    const nAddons = $derived(shownAddons(row, choice, false));
    const sAddons = $derived(shownAddons(row, choice, true));

    let firstAddonIndex = $derived.by(() => {
        if (nAddons) {
            for (let i = 0; i < nAddons.length; i++) {
                const addon = nAddons[i];
                if (!addon.skipIndex) {
                    return {source: 'n', index: i};
                }
            }
        }
        if (sAddons) {
            for (let i = 0; i < sAddons.length; i++) {
                const addon = sAddons[i];
                if (!addon.skipIndex) {
                    return {source: 's', index: i};
                }
            }
        }
        return {source: 'none', index: -1};
    });
    let backgroundStyle = $derived(getStyling('privateBackgroundIsOn', row, choice));
    let filterStyle = $derived(getStyling('privateFilterIsOn', row, choice));
    let multiChoiceStyle = $derived(getStyling('privateMultiChoiceIsOn', row, choice));
    let objectImageStyle = $derived(getStyling('privateObjectImageIsOn', row, choice));
    let objectStyle = $derived(getStyling('privateObjectIsOn', row, choice));
    let textStyle = $derived(getStyling('privateTextIsOn', row, choice));

    let choiceImageBoxWidth = $derived(typeof objectImageStyle.objectImageBoxWidth !== 'undefined' ? objectImageStyle.objectImageBoxWidth : 50);

    let isEnabled = $derived.by(() => {
        return choice.isActive || checkRequirements(choice.requireds);
    });
    let addonJustify = $derived.by(() => {
        const result: string[] = [];

        if (choice.addonJustify) {
            let justify = choice.addonJustify;
            if (choice.addonJustify === 'fill') justify = 'start';

            result.push(`justify-${justify}`);

            if (!sAddons && choice.addonJustify !== 'fill') {
                result.push(`align-content--${justify}`);
            }
        }

        return ` ${result.join(' ')}`;
    });
    let isActive = $derived(choice.isActive);
    let canClickMore = $derived(!!choice.isAction || !!choice.allowSelectByClick && choice.multipleUseVariable === 0);
    let hasPicture = $derived(!!choice.image || isAlive(choice.scene));
    let oriRow = $derived(row.isResultRow ? ownRow(row, choice.id) : row);
    let look: Look = $derived(!isEnabled ? 'req' : isActive && !choice.isAction ? 'sel' : 'unsel');
    let padding = $derived(`padding: ${objectStyle.objectTextPadding}px;`);
    let objectTitle = $derived(css({
        ...textCss(textStyle, 'objectTitle', lookColor(filterStyle, look, 'CTitle')),
        padding: objectStyle.titlePaddingIsOn ? padding : '',
    }));
    let objectText = $derived(css({ ...textCss(textStyle, 'objectText', lookColor(filterStyle, look, 'CText')), padding }));
    let scoreText = $derived(css(textCss(textStyle, 'scoreText', lookColor(filterStyle, look, 'SText'))));
    let objectImage = $derived(imageCss(objectImageStyle, 'object', row.objectImgObjectFillHeight, lookColor(filterStyle, look, 'ImgBorder')));
    let oriTitleKey = $derived(replaceText(oriRow.title !== '' ? oriRow.title : oriRow.debugTitle || ''));
    let choiceTitleKey = $derived(shownText(replaceText(choice.title), choice.textRules));
    /** A title alone, like "Next": a skin gives it a frame of its own (editor: skin.ts). */
    let isSmall = $derived(!!app.editorSkin && !choice.text && !choice.talk && !hasPicture && !choice.scores?.length && !choice.addons?.length);
    let choiceTextKey = $derived(shownText(replaceText(choice.text), choice.textRules));
    let multiChoiceCounter = $derived.by(() => {
        if (choice.showMulInAddon || choice.isAction) return false;
        if (choice.hideMultipleCounter) return isEnabled;
        return true;
    });

    // Colors, gradient and filters of the look. With selectable addons they go to the choice's own part (objectFilter):
    // each addon has a look of its own.
    let lookCss = $derived.by(() => {
        const parts: Record<string, string> = {};
        const bgColor = lookColor(filterStyle, look, 'Bg');
        const gradient = lookGradient(objectStyle, 'object', look);

        if (bgColor !== undefined) {
            parts.bgColor = `background-color: ${bgColor};`;
            if (!filterStyle[`${look}OverlayOnImage`]) parts.bgImage = '';
        }
        if (gradient) parts.bgImage = gradient;
        if (isEnabled && app.isPointerCursor && !choice.isNotSelectable && (!choice.isSelectableMultiple || canClickMore)) {
            parts.cursor = 'cursor: pointer;';
        }
        return parts;
    });
    let objectBackground = $derived.by(() => {
        const s = objectStyle;
        const bg = backgroundStyle;
        const borderColor = lookColor(filterStyle, look, 'Border');
        const filters = s.objectDropShadowIsOn && !s.objectUseBoxShadowIsOn ? [dropShadow(s, 'object')] : [];

        return css({
            borderImage: s.objectBorderImage ? borderImage(s, 'object') : '',
            bgImage: bg.objectBackgroundImage ? backgroundImage(bg.objectBackgroundImage, bg.isObjectBackgroundRepeat, bg.isObjectBackgroundFitIn) : '',
            bgColor: bg.objectBgColorIsOn ? `background-color: ${hexToRgba(bg.objectBgColor)};` : '',
            margin: `margin: ${s.objectMargin}px;`,
            radius: corners(s, 'object'),
            overflow: s.objectOverflowIsOn ? 'overflow: hidden;' : '',
            border: s.objectBorderIsOn || borderColor !== undefined ? border(s, 'object', borderColor) : '',
            boxShadow: s.objectDropShadowIsOn && s.objectUseBoxShadowIsOn ? boxShadow(s, 'object') : '',
            ...(sAddons ? {} : lookCss),
            filter: filterCss(sAddons ? filters : [...filters, ...filtersOf(filterStyle, look)]),
        });
    });
    let objectFilter = $derived.by(() => {
        const [left, right] = [innerCorner(objectStyle, 'TopLeft'), innerCorner(objectStyle, 'TopRight')];
        const unit = objectStyle.objectBorderRadiusIsPixels ? 'px' : '%';

        return css({
            ...lookCss,
            radius: left && right ? `border-radius: ${left}${unit} ${right}${unit} 0 0;` : '',
            filter: filterCss(filtersOf(filterStyle, look)),
        });
    });

    $effect(() => {
        if (mainDiv) options.mainDiv = mainDiv;
        if (isBackpack) options.isBackpack = isBackpack;
    });

    async function handleCounter(isSel: boolean) {
        if (row.isInfoRow) return;

        const origRow = ownRow(row, choice.id);

        options.isOverDlg = false;
        options.isOverImg = false;
        options.linkedObjects = [];

        if (isSel) {
            if (!choice.isNotSelectable) await selectedOneMore(choice, origRow, options);
        } else {
            if (!choice.selectOnce) await selectedOneLess(choice, origRow, options);
        }
    }

    function activateObject(e?: MouseEvent) {
        if (row.isInfoRow) return;

        const target = e && e.target ? e.target as HTMLElement : null
        if (target?.closest('.talk')) return;
        const origRow = ownRow(row, choice.id);

        options.isOverDlg = false;
        options.isOverImg = false;
        options.linkedObjects = [];
        if (target && choice.addons && choice.addons.length > 0) {
            if (closestByClassPrefix(target, 'addon-selectable', 'addon')) return;
        }

        if (choice.isSelectableMultiple) {
            if (canClickMore) {
                if (target) {
                    if (closestByClassPrefix(target, 'multi-', 'choice')) return;
                }
                selectedOneMore(choice, origRow, options);
            }
        } else {
            if (choice.isActive) {
                if (!choice.selectOnce && !choice.forcedActivated) deselectObject(choice, origRow, options);
            } else if (!choice.isNotSelectable) {
                selectObject(choice, origRow, options);
            }
        }
    }
</script>

<style>
    .card-scene { position:relative; isolation:isolate; overflow:hidden; }
</style>
