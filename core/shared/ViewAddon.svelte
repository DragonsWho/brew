<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="text-center d-column {addonWidthClass()}">
    {#if addon.template >= 4 || addon.template === 1 || (app.minimizeTemplate && windowWidth <= app.smallerScreenPx)}
        <div class="addon {addonClass}{overlay ? ' bg-overlay' : ''}" style={addonBackground} onclickcapture={addon.isSelectable ? (e) => activateObject(e) : undefined}>
            {#if (addon.template === 1 || (app.minimizeTemplate && windowWidth <= app.smallerScreenPx)) && addon.image && !row.addonImageRemoved}
                {@render addonImg()}
            {/if}
            {#if addon.title !== '' && !row.addonTitleRemoved}
                {#key addonTitleKey}
                    <h3 class="m-0" style={addonTitle}>
                        {@html DOMPurify.sanitize(addonTitleKey, sanitizeArg)}
                    </h3>
                {/key}
            {/if}
            {@render counters(0)}
            {@render scores()}
            {@render counters(1)}
            {@render requireds()}
            {@render counters(2)}
            {#if addon.template === 5 && (!app.minimizeTemplate || windowWidth > app.smallerScreenPx) && addon.image && !row.addonImageRemoved}
                {@render addonImg()}
            {/if}
            {@render addonTextP()}
            {@render counters(3)}
            {#if addon.template === 4 && (!app.minimizeTemplate || windowWidth > app.smallerScreenPx) && addon.image && !row.addonImageRemoved}
                {@render addonImg()}
            {/if}
            {@render counters(4)}
        </div>
    {:else}
        <div class="row addon {addonClass}{overlay ? ' bg-overlay' : ''}" style={addonBackground} onclickcapture={addon.isSelectable ? (e) => activateObject(e) : undefined}>
            {#if addon.template === 2}
                {@render imageColumn()}
                {@render infoColumn()}
            {:else if addon.template === 3}
                {@render infoColumn()}
                {@render imageColumn()}
            {/if}
        </div>
    {/if}
</div>

<!-- Repeated markup pieces of the templates above (snippets add no DOM of their own). -->
{#snippet addonImg()}
    {#if addon.imageSourceTooltip}
        <img use:tooltip={addon.imageSourceTooltip} oncontextmenu={() => copyTooltip(addon.imageSourceTooltip)} src={addon.image} style={addonImage} alt="" loading={preloadImages ? 'eager' : 'lazy'}>
    {:else}
        <img src={addon.image} style={addonImage} alt="" loading={preloadImages ? 'eager' : 'lazy'}>
    {/if}
{/snippet}

<!-- The parent choice's counter (first addon only) and the addon's own counter. -->
{#snippet counters(position: number)}
    {#if multiChoiceCounter && multiChoiceStyle.multiChoiceCounterPosition === position}
        {#if choice.showMulInAddon && isFirst}
            <ViewMultiChoice isEnabled={!!isEnabled && !row.isInfoRow && !choice.isNotSelectable} row={row} choice={choice} selectedOneMore={() => handleCounter(choice, true)} selectedOneLess={() => handleCounter(choice, false)} />
        {/if}
        {#if addon.isSelectableMultiple}
            <ViewMultiChoice isEnabled={!!isEnabled && !row.isInfoRow && !choice.isNotSelectable} row={row} choice={choice} addon={addon as SelectableAddon} selectedOneMore={() => handleCounter(addon as SelectableAddon, true)} selectedOneLess={() => handleCounter(addon as SelectableAddon, false)} />
        {/if}
    {/if}
{/snippet}

{#snippet scores()}
    {#if !row.objectScoreRemoved}
        {#if choice.showScoreInAddon && isFirst}
            {#each choice.scores as score (score)}
                <ViewScore score={score} row={row} choice={choice} data={choice} />
            {/each}
        {/if}
        {#if addon.scores}
            {#each addon.scores as score (score)}
                <ViewScore score={score} row={row} choice={choice} data={addon as SelectableAddon} />
            {/each}
        {/if}
    {/if}
{/snippet}

{#snippet requireds()}
    {#if !row.objectRequirementRemoved}
        {#if choice.showReqInAddon && isFirst}
            {#each choice.requireds as required (required)}
                <ViewRequired required={required} scoreText={scoreText} />
            {/each}
        {/if}
        {#each addon.requireds as required (required)}
            <ViewRequired required={required} scoreText={scoreText} />
        {/each}
    {/if}
{/snippet}

{#snippet addonTextP()}
    {#if addon.text !== '' && !row.addonTextRemoved}
        {#key addonTextKey}
            <p class="mb-0" style={addonText}>
                {@html DOMPurify.sanitize(addonTextKey, sanitizeArg)}
            </p>
        {/key}
    {/if}
{/snippet}

<!-- Templates 2/3: image column and text column, placed left/right. -->
{#snippet imageColumn()}
    <div class="col p-0 text-center" style="max-width: {addonImageBoxWidth}%">
        {#if addon.image && !row.addonImageRemoved}
            {@render addonImg()}
        {/if}
    </div>
{/snippet}

{#snippet infoColumn()}
    <div class="col p-0 text-center" style="max-width: {100 - addonImageBoxWidth}%">
        {#if addon.title !== '' && !row.addonTitleRemoved}
            {#key addonTitleKey}<h2 class="mb-0" style={addonTitle}>{@html DOMPurify.sanitize(addonTitleKey, sanitizeArg)}</h2>{/key}
        {/if}
        {@render counters(0)}
        {@render scores()}
        {@render counters(1)}
        {@render requireds()}
        {@render counters(2)}
        {@render addonTextP()}
        {@render counters(3)}
        {@render counters(4)}
    </div>
{/snippet}

<script lang="ts">
    import DOMPurify from 'dompurify';
    import { backgroundImage, border, borderImage, boxShadow, copyTooltip, corners, css, dropShadow, filterCss, filtersOf, imageCss, innerCorner, lookColor, lookGradient, ownRow, textCss, type Look } from './item-style';
    import ViewMultiChoice from './ViewMultiChoice.svelte';
    import ViewRequired from './ViewRequired.svelte';
    import ViewScore from './ViewScore.svelte';
    import { app, sanitizeArg, winWidth } from '../store/state/app.svelte';
    import { checkRequirements } from '../store/engine/requirements';
    import { getStyling, hexToRgba, closestByClassPrefix } from '../store/styling/styling';
    import { replaceText } from '../store/text/words';
    import { objectWidthToNum, widthToNum, fixedWidth } from '../store/layout/width';
    import { selectedOneMore, deselectObject, selectObject, selectedOneLess } from '../store/engine/select';
    import type { Choice, Row, Addon, SelectableAddon, ChoiceOptions } from '../store/types';
    import { tooltip } from '../custom/tooltip/store.svelte';

    let { addon, row, choice, bCreatorMode, isEnabled, windowWidth = 0, preloadImages = false, index, isFirst, isBackpack = false, mainDiv, list }: { isEditModeOn?: boolean; addon: Addon | SelectableAddon; row: Row; choice: Choice; bCreatorMode?: boolean; isEnabled?: boolean; windowWidth?: number; preloadImages?: boolean; index?: number; isFirst?: boolean; isBackpack?: boolean; mainDiv?: HTMLDivElement; list?: SelectableAddon[]; } = $props();

    const linkedObjects: string[] = [];
    // svelte-ignore state_referenced_locally
    const options: ChoiceOptions = {linkedObjects: linkedObjects, mainDiv: mainDiv, bCreatorMode: bCreatorMode, isBackpack: isBackpack, isOverDlg: false, isOverImg: false};
    
    let isActive = $derived(typeof choice !== 'undefined' ? choice.isActive : false);
    let addonImageStyle = $derived(getStyling('privateAddonImageIsOn', row, choice));
    let addonStyle = $derived(getStyling('privateAddonIsOn', row, choice));
    let filterStyle = $derived(getStyling('privateFilterIsOn', row, choice));
    let objectImageStyle = $derived(getStyling('privateObjectImageIsOn', row, choice));
    let objectStyle = $derived(getStyling('privateObjectIsOn', row, choice));
    let textStyle = $derived(getStyling('privateTextIsOn', row, choice));
    let multiChoiceStyle = $derived(getStyling('privateMultiChoiceIsOn', row, choice));
    let addonEnabled = $derived(checkRequirements(addon.requireds));
    let addonTitleKey = $derived(replaceText(addon.title));
    let addonTextKey = $derived(replaceText(addon.text));
    let addonImageBoxWidth = $derived(typeof addonImageStyle.addonImageBoxWidth !== 'undefined' ? addonImageStyle.addonImageBoxWidth : 50);
    let overlay = $derived.by(() => {
        if (addonStyle.useAddonDesign && addonStyle.isAddonBackgroundOverlay) return true;
        if (addon.isSelectable) {
            if (addon.isActive && filterStyle.selOverlayOnImage) return true;
            if (!addonEnabled && filterStyle.reqOverlayOnImage) return true;
        }
        return false
    });
    let multiChoiceCounter = $derived.by(() => {
        if (isFirst && choice.showMulInAddon) {
            if (choice.hideMultipleCounter) return isEnabled;
            return true;
        } else if ((addon.isSelectable && addon.hideMultipleCounter)) {
            return isEnabled;
        }
        return true;
    });
    let addonClass = $derived.by(() => {
        const result: string[] = [];
        if (addon.isSelectable) {
            result.push('addon-selectable');
            result.push(`addon-${addon.id}`);

            if (addon.isActive) {
                result.push('addon-selected');
            } else {
                result.push('addon-unselected');
            }
        }
        if (isEnabled && addonEnabled) {
            result.push('addon-enabled');
        } else {
            result.push('addon-disabled');
        }
        result.push('flex-grow-1');
        return result.join(' ');
    });
    
    let isOn = $derived(addon.isActive || (isActive && !addon.isSelectable));
    let look: Look = $derived(!isEnabled || !addonEnabled ? 'req' : isOn ? 'sel' : 'unsel');
    // Text and image border follow the choice's requirements only.
    let textLook: Look = $derived(!isEnabled ? 'req' : isOn ? 'sel' : 'unsel');
    let ownDesign = $derived(!!addonStyle.useAddonDesign);

    // Without a design of its own the addon is a plain part of the choice's box; a selectable one still shows its look.
    let addonBackground = $derived.by(() => {
        const s = addonStyle;
        const parts: Record<string, string> = {};
        const filters: string[] = [];

        if (ownDesign) {
            if (s.addonBorderImage) parts.borderImage = borderImage(s, 'addon');
            if (s.useAddonBackgroundImage && s.addonBackgroundImage) parts.bgImage = backgroundImage(s.addonBackgroundImage, s.isAddonBackgroundRepeat, s.isAddonBackgroundFitIn);
            if (s.addonBgColorIsOn) parts.bgColor = `background-color: ${hexToRgba(s.addonBgColor)};`;
            parts.margin = `margin: ${s.addonMargin}px;`;
            parts.radius = corners(s, 'addon');
            if (s.addonOverflowIsOn) parts.overflow = 'overflow: hidden;';
            if (s.addonBorderIsOn) parts.border = border(s, 'addon');
            parts.bgImage = lookGradient(s, 'addon', 'unsel') ?? parts.bgImage;
            if (s.addonDropShadowIsOn) {
                if (s.addonUseBoxShadowIsOn) parts.boxShadow = boxShadow(s, 'addon');
                else filters.push(dropShadow(s, 'addon'));
            }
        }

        const borderColor = lookColor(filterStyle, look, 'Border');
        if (borderColor !== undefined) {
            if (ownDesign && (look === 'sel' || addon.isSelectable || isEnabled)) parts.border = border(s, 'addon', borderColor);
            else if (look === 'req' && addon.isSelectable) parts.border = border(objectStyle, 'object', borderColor);
        }
        if (addon.isSelectable || (look === 'req' && isEnabled)) {
            const bgColor = lookColor(filterStyle, look, 'Bg');
            if (bgColor !== undefined) {
                parts.bgColor = `background-color: ${bgColor};`;
                if (!filterStyle[`${look}OverlayOnImage`]) parts.bgImage = '';
            }
            if (look === 'sel' && !ownDesign) parts.radius = choiceCorners();
            filters.push(...filtersOf(filterStyle, look));
        }
        if (ownDesign ? look === 'sel' || addon.isSelectable || isEnabled : addon.isSelectable) {
            parts.bgImage = (ownDesign ? lookGradient(s, 'addon', look) : lookGradient(objectStyle, 'object', look)) ?? parts.bgImage;
        }
        if (addon.isSelectable && look !== 'req' && app.isPointerCursor && !addon.isNotSelectable && (!addon.isSelectableMultiple || (addon.allowSelectByClick && addon.multipleUseVariable === 0))) {
            parts.cursor = 'cursor: pointer;';
        }
        return css({ ...parts, filter: filterCss(filters) });
    });

    let padding = $derived(`padding: ${ownDesign ? addonStyle.addonTextPadding : objectStyle.objectTextPadding}px;`);
    let addonTitle = $derived(css({
        ...textCss(textStyle, 'addonTitle', lookColor(filterStyle, textLook, 'ATitle')),
        padding: (ownDesign ? addonStyle : objectStyle).titlePaddingIsOn ? padding : '',
    }));
    let addonText = $derived(css({ ...textCss(textStyle, 'addonText', lookColor(filterStyle, textLook, 'AText')), padding }));
    let scoreText = $derived(css(textCss(textStyle, 'scoreText', lookColor(filterStyle, textLook, 'SText'))));
    let addonImage = $derived.by(() => {
        const borderColor = lookColor(filterStyle, textLook, 'ImgBorder');
        return addonImageStyle.useAddonImage
            ? imageCss(addonImageStyle, 'addon', choice.addonImgObjectFillHeight, borderColor)
            : imageCss(objectImageStyle, 'object', row?.objectImgObjectFillHeight, borderColor);
    });

    function addonWidthClass() {
        const addonWidth = (addon.addonWidth || 'col-12');
        const addonWidthNum = objectWidthToNum(addonWidth);
        const objectsPerRowNum = app.objectsPerRow === 'col-6' ? 2 : app.objectsPerRow === 'col-4' ? 3 : 4;
        if ($winWidth > 1280) {
            return addonWidth;
        } else if ($winWidth > app.smallerScreenPx) {
            if (app.objectsPerRow === 'default') return fixedWidth(addonWidth);
            switch(addonWidthNum) {
                case 1: return 'col-12';
                case 2: return 'col-6';
                case 3: return objectsPerRowNum > 2 ? 'col-4' : app.objectsPerRow;
                case 4: return objectsPerRowNum > 3 ? 'col-3' : app.objectsPerRow;
                default: return app.objectsPerRow;
            }
        } else if ($winWidth > 480) {
            return addonWidthNum === 1 ? 'col-12' : 'col-6';
        }
        return 'col-12';
    }

    /** Corners of the choice's box that this addon lies in. */
    function choiceCorners() {
        const unit = objectStyle.objectBorderRadiusIsPixels ? 'px' : '%';
        const isTop = isFirst && choice.title === '' && choice.text === '';
        const bottom = getRadius();
        const inner = (on: boolean | undefined, corner: Parameters<typeof innerCorner>[1]) => `${on ? innerCorner(objectStyle, corner) : 0}${unit}`;
        return `border-radius: ${inner(isTop, 'TopLeft')} ${inner(isTop, 'TopRight')} ${inner(bottom.r, 'BottomRight')} ${inner(bottom.l, 'BottomLeft')};`;
    }

    function getRadius() {
        if (!objectStyle.objectBorderRadiusBottomLeft && !objectStyle.objectBorderRadiusBottomRight) return {l: false, r: false};
        if (typeof list !== 'undefined' && typeof index !== 'undefined') {
            const width = addonWidthClass();
            const num = widthToNum(width);
            if (list.length === index + 1) {
                if (num === 1) return {l: true, r: true};
                if (index > 0) {
                    if (widthToNum(list[index - 1].addonWidth || 'col-12') + num <= 1) {
                        return {l: false, r: true};
                    } else {
                        return {l: true, r: true};
                    }
                }
            } else {
                let val = 0;
                for (let i = 0; i < index; i++) {
                    const item = list[i];
                    const inNum = widthToNum(item.addonWidth || 'col-12');

                    val += inNum;
                    if (val > 1) val = inNum;
                }
                val += num;
                if (val > 1) {
                    val = num;
                    for (let i = index + 1; i < list.length; i++) {
                        const item = list[i];
                        const inNum = widthToNum(item.addonWidth || 'col-12');

                        val += inNum;
                        if (val > 1) return {l: false, r: false};
                    }
                    return {l: true, r: false};
                }
            }
        }
        return {l: false, r: false};
    }

    async function handleCounter(data: Choice | SelectableAddon, isSel: boolean) {
        if (row.isInfoRow || (data.parentId && !data.isSelectable)) return;

        const origRow = ownRow(row, data.id);

        options.isOverDlg = false;
        options.isOverImg = false;

        if (isSel) {
            if (!data.isNotSelectable) await selectedOneMore(data, origRow, options);
        } else {
            if (!data.selectOnce) await selectedOneLess(data, origRow, options);
        }
    }

    function activateObject(e?: MouseEvent) {
        if (!addon.isSelectable || row.isInfoRow || addon.forcedActivated || !checkRequirements(choice.requireds)) return;

        const target = e && e.target ? e.target as HTMLElement : null
        const origRow = ownRow(row, addon.id);

        options.isOverDlg = false;
        options.isOverImg = false;

        if (addon.isSelectableMultiple) {
            if (addon.allowSelectByClick && addon.multipleUseVariable === 0) {
                if (target) {
                    if (closestByClassPrefix(target, 'multi-', 'addon-')) return;
                }
                selectedOneMore(addon, origRow, options);
            }
        } else {
            if (addon.isActive) {
                if (!addon.selectOnce) deselectObject(addon, origRow, options);
            } else if (!addon.isNotSelectable) {
                selectObject(addon, origRow, options);
            }
        }
    }
</script>